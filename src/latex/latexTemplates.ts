/**
 * LaTeX Template System for Resume Generation
 * Provides professional LaTeX templates and utilities for resume compilation
 *
 * Third-party attribution:
 * - Includes helpers for `moderncv`-style command generation.
 * - See THIRD_PARTY_NOTICES.md for upstream links and license references.
 */

/**
 * Escape special LaTeX characters
 */
export function escapeLatex(text: string): string {
  if (!text) return '';
  return text
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/[&%$#_{}]/g, '\\$&')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
}

/**
 * Format date range for LaTeX
 */
export function formatDateRange(startDate?: string, endDate?: string): string {
  if (!startDate) return '';
  const end = endDate || 'Present';
  return `${escapeLatex(startDate)} -- ${escapeLatex(end)}`;
}

/**
 * Generate LaTeX document preamble
 */
export function getDocumentPreamble(): string {
  return `\\documentclass[11pt,a4paper,sans]{moderncv}

% Modern CV theme
\\moderncvstyle{classic}
\\moderncvcolor{blue}

% Character encoding
\\usepackage[utf8]{inputenc}

% Adjust page margins
\\usepackage[scale=0.85]{geometry}

% Personal data
\\name{}{} % Will be filled from contact section
\\phone[mobile]{}
\\email{}
\\social[linkedin]{}

% Adjust itemize spacing
\\usepackage{enumitem}
\\setlist[itemize]{leftmargin=*, topsep=2pt, itemsep=1pt}

\\begin{document}
\\makecvtitle
`;
}

/**
 * Generate LaTeX document footer
 */
export function getDocumentFooter(): string {
  return `\\end{document}`;
}

/**
 * Generate contact information section
 */
export function generateContactSection(
  title: string,
  subtitle?: string,
  location?: string
): string {
  const parts: string[] = [];
  
  if (title) {
    // Extract name from title
    parts.push(`\\name{${escapeLatex(title)}}{}`);
  }
  
  if (subtitle) {
    // Parse email and phone from subtitle
    const emailMatch = subtitle.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    const phoneMatch = subtitle.match(/\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})/);
    const linkedinMatch = subtitle.match(/linkedin\.com\/in\/([a-zA-Z0-9-]+)/);
    
    if (emailMatch) {
      parts.push(`\\email{${escapeLatex(emailMatch[1])}}`);
    }
    if (phoneMatch) {
      parts.push(`\\phone[mobile]{${escapeLatex(phoneMatch[0])}}`);
    }
    if (linkedinMatch) {
      parts.push(`\\social[linkedin]{${escapeLatex(linkedinMatch[1])}}`);
    }
  }
  
  if (location) {
    parts.push(`\\address{${escapeLatex(location)}}`);
  }
  
  return parts.join('\n');
}

/** Detail-like value: either a plain string or { boldPrefix?: string; text: string } */
export type DetailLike = string | { boldPrefix?: string; text?: string };

function renderDetail(detail: DetailLike): string {
  if (detail && typeof detail === 'object') {
    const anyD = detail as any;
    const prefix = typeof anyD.boldPrefix === 'string' && anyD.boldPrefix.trim()
      ? `\\textbf{${escapeLatex(anyD.boldPrefix)}}`
      : '';
    const body = typeof anyD.text === 'string' ? anyD.text : '';
    const bodyEscaped = escapeLatex(body);
    return prefix ? `${prefix} ${bodyEscaped}` : bodyEscaped;
  }
  return escapeLatex(detail ? String(detail) : '');
}

/**
 * Generate experience entry
 */
export function generateExperienceEntry(
  title: string,
  subtitle?: string,
  startDate?: string,
  endDate?: string,
  location?: string,
  details?: DetailLike[]
): string {
  const parts: string[] = [];
  const dateRange = formatDateRange(startDate, endDate);
  
  // Start cventry
  parts.push(`\\cventry{${dateRange}}{${escapeLatex(title)}}{${escapeLatex(subtitle || '')}}{${escapeLatex(location || '')}}{}{%`);
  
  if (details && details.length > 0) {
    parts.push(`  \\begin{itemize}`);
    details.forEach(detail => {
      parts.push(`    \\item ${renderDetail(detail)}`);
    });
    parts.push(`  \\end{itemize}`);
  }
  
  parts.push(`}`);
  return parts.join('\n');
}

/**
 * Generate education entry
 */
export function generateEducationEntry(
  title: string,
  subtitle?: string,
  startDate?: string,
  endDate?: string,
  location?: string,
  details?: DetailLike[]
): string {
  const parts: string[] = [];
  const dateRange = formatDateRange(startDate, endDate);
  
  parts.push(`\\cventry{${dateRange}}{${escapeLatex(title)}}{${escapeLatex(subtitle || '')}}{${escapeLatex(location || '')}}{}{`);
  
  if (details && details.length > 0) {
    parts.push(`  \\begin{itemize}`);
    details.forEach(detail => {
      parts.push(`    \\item ${renderDetail(detail)}`);
    });
    parts.push(`  \\end{itemize}`);
  }
  
  parts.push(`}`);
  
  return parts.join('\n');
}

/**
 * Generate project entry
 */
export function generateProjectEntry(
  title: string,
  subtitle?: string,
  startDate?: string,
  endDate?: string,
  details?: DetailLike[]
): string {
  const parts: string[] = [];
  const dateRange = startDate ? formatDateRange(startDate, endDate) : '';
  
  parts.push(`\\cventry{${dateRange}}{${escapeLatex(title)}}{${escapeLatex(subtitle || '')}}{}{}{`);
  
  if (details && details.length > 0) {
    parts.push(`  \\begin{itemize}`);
    details.forEach(detail => {
      parts.push(`    \\item ${renderDetail(detail)}`);
    });
    parts.push(`  \\end{itemize}`);
  }
  
  parts.push(`}`);
  
  return parts.join('\n');
}

/**
 * Generate skills section
 */
export function generateSkillsEntry(
  title: string,
  details?: DetailLike[]
): string {
  const parts: string[] = [];
  
  parts.push(`\\cvitem{${escapeLatex(title)}}{`);
  
  if (details && details.length > 0) {
    parts.push(`  \\begin{itemize}`);
    details.forEach(detail => {
      parts.push(`    \\item ${renderDetail(detail)}`);
    });
    parts.push(`  \\end{itemize}`);
  }
  
  parts.push(`}`);
  
  return parts.join('\n');
}

/**
 * Generate section header
 */
export function generateSectionHeader(title: string): string {
  return `\\section{${escapeLatex(title)}}`;
}
