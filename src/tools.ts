import { v4 as uuidv4 } from 'uuid';
import { writeFile } from 'node:fs/promises';
import { join, resolve, normalize } from 'node:path';
import { homedir } from 'node:os';
import { supabase, getAccessToken, getUserId, API_BASE_URL } from './supabase.js';
import type { ResumeSection, ResumeItem, LatexTemplateId } from './types.js';
import {
  convertResumeToSimpleLatex,
  convertResumeToModernCvLatex,
  convertResumeToSb2novLatex,
} from './latex/latexConverter.js';

// ---------- helpers ----------

interface VersionRow {
  id: string;
  name: string;
  data: {
    schemaVersion?: string;
    isMain?: boolean;
    sortOrder?: number;
    sections: ResumeSection[];
    sidebarItems: ResumeItem[];
    structured?: Record<string, unknown>;
  };
}

function isMainVersionRow(row: VersionRow): boolean {
  if (row.data?.isMain === true) return true;
  const normalized = (row.name || '').trim().toLowerCase();
  return normalized === 'main resume' || normalized === 'main version';
}

async function loadVersions(): Promise<VersionRow[]> {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from('resume_versions')
    .select('id, name, data')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) throw new Error(`Failed to load versions: ${error.message}`);
  const rows = ((data || []) as VersionRow[]);
  return rows.sort((a, b) => {
    const mainDiff = Number(isMainVersionRow(b)) - Number(isMainVersionRow(a));
    if (mainDiff !== 0) return mainDiff;
    const orderA = typeof a.data?.sortOrder === 'number' ? a.data.sortOrder : Number.MAX_SAFE_INTEGER;
    const orderB = typeof b.data?.sortOrder === 'number' ? b.data.sortOrder : Number.MAX_SAFE_INTEGER;
    return orderA - orderB;
  });
}

async function loadVersion(versionId?: string): Promise<VersionRow> {
  const versions = await loadVersions();
  if (versions.length === 0) throw new Error('No resume versions found');

  if (versionId) {
    const v = versions.find((r) => r.id === versionId);
    if (!v) throw new Error(`Version ${versionId} not found`);
    return v;
  }
  return versions.find((v) => isMainVersionRow(v)) || versions[0];
}

// ---------- tool handlers (read-only + create + download) ----------

export async function listVersions(): Promise<string> {
  const versions = await loadVersions();
  const list = versions.map((v) => ({
    id: v.id,
    name: v.name,
    isMain: isMainVersionRow(v),
  }));
  return JSON.stringify(list, null, 2);
}

export async function getResume(versionId?: string): Promise<string> {
  const v = await loadVersion(versionId);
  return JSON.stringify(
    {
      id: v.id,
      name: v.name,
      isMain: isMainVersionRow(v),
      schemaVersion: v.data?.schemaVersion || '2.0',
      sections: v.data.sections,
      structured: v.data.structured || null,
    },
    null,
    2
  );
}

export async function createVersion(
  name: string,
  sections: { title: string; layout?: string; items?: Partial<ResumeItem>[] }[]
): Promise<string> {
  const userId = await getUserId();
  const id = uuidv4();

  const builtSections: ResumeSection[] = sections.map((s) => ({
    id: uuidv4(),
    title: s.title,
    layout: (s.layout as ResumeSection['layout']) || 'entries',
    items: (s.items || []).map((item) => ({
      ...item,
      id: item.id || uuidv4(),
      type: item.type || s.title.toLowerCase().replace(/\s+/g, '_'),
      title: item.title || '',
    })) as ResumeItem[],
  }));

  const { error } = await supabase.from('resume_versions').insert({
    id,
    user_id: userId,
    name,
    data: {
      schemaVersion: '2.0',
      isMain: false,
      sections: builtSections,
      sidebarItems: [],
    },
  });
  if (error) throw new Error(`Failed to create version: ${error.message}`);

  return JSON.stringify({ id, name, isMain: false, sections: builtSections }, null, 2);
}

export async function downloadPdf(
  template: LatexTemplateId = 'rendercv',
  versionId?: string,
  outputPath?: string
): Promise<string> {
  const v = await loadVersion(versionId);
  const sections = v.data.sections || [];

  // Convert to LaTeX
  const converters: Record<LatexTemplateId, typeof convertResumeToSimpleLatex> = {
    rendercv: convertResumeToSimpleLatex,
    moderncv: convertResumeToModernCvLatex,
    sb2nov: convertResumeToSb2novLatex,
  };
  const convert = converters[template] || convertResumeToSimpleLatex;
  const latex = convert(sections);

  // Compile via backend API
  const token = await getAccessToken();
  const res = await fetch(`${API_BASE_URL}/latex/compile`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ latex, filename: `${v.name || 'resume'}.pdf` }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as Record<string, unknown>;
    throw new Error(
      (body.error as string) || `PDF compilation failed (HTTP ${res.status})`
    );
  }

  const arrayBuf = await res.arrayBuffer();
  const pdfBuffer = Buffer.from(arrayBuf);

  // Write to disk
  const safeName = (v.name || 'resume').replace(/[^a-zA-Z0-9_.-]+/g, '_');
  let filePath = outputPath || join(homedir(), 'Downloads', `${safeName}.pdf`);

  // Validate output path to prevent path traversal / arbitrary file writes
  filePath = resolve(normalize(filePath));
  if (!filePath.endsWith('.pdf')) {
    throw new Error('Output path must end with .pdf');
  }
  const home = homedir();
  if (!filePath.startsWith(home)) {
    throw new Error('Output path must be within the user home directory');
  }

  await writeFile(filePath, pdfBuffer);

  return `PDF saved to ${filePath} (${pdfBuffer.length} bytes)`;
}
