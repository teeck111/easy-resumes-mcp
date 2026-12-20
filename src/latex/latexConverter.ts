import { ResumeSection, ResumeItem } from '../types.js';
import {
  getDocumentPreamble,
  getDocumentFooter,
  generateSectionHeader,
  generateContactSection,
  generateExperienceEntry,
  generateEducationEntry,
  generateProjectEntry,
  generateSkillsEntry,
  escapeLatex,
} from './latexTemplates.js';

export type LatexTemplateId = 'rendercv' | 'moderncv' | 'sb2nov';

export interface LatexOptions {
  fontScale?: number; // integer step, e.g. -2..+2
  marginScale?: number; // integer step, e.g. -2..+2
}

/**
 * Convert resume item to LaTeX based on its type
 */
function convertItemToLatex(item: ResumeItem, sectionId: string): string {
  switch (sectionId) {
    case 'contact':
      return generateContactSection(item.title, item.subtitle, item.location);
    
    case 'experience':
      return generateExperienceEntry(
        item.title,
        item.subtitle,
        item.startDate,
        item.endDate,
        item.location,
        item.details
      );
    
    case 'education':
      return generateEducationEntry(
        item.title,
        item.subtitle,
        item.startDate,
        item.endDate,
        item.location,
        item.details
      );
    
    case 'projects':
      return generateProjectEntry(
        item.title,
        item.subtitle,
        item.startDate,
        item.endDate,
        item.details
      );
    
    case 'skills':
      return generateSkillsEntry(item.title, item.details);
    
    default:
      // Generic entry for unknown types
      return generateExperienceEntry(
        item.title,
        item.subtitle,
        item.startDate,
        item.endDate,
        item.location,
        item.details
      );
  }
}

/**
 * Convert resume section to LaTeX
 */
function convertSectionToLatex(section: ResumeSection): string {
  const parts: string[] = [];
  
  // Skip contact section header as it's handled by makecvtitle
  if (section.id !== 'contact') {
    parts.push(generateSectionHeader(section.title));
    parts.push('');
  }
  
  // Convert each item
  section.items.forEach(item => {
    const itemLatex = convertItemToLatex(item, section.id);
    if (itemLatex) {
      parts.push(itemLatex);
      parts.push('');
    }
  });
  
  return parts.join('\n');
}

/**
 * Convert full resume data to complete LaTeX document
 */
export function convertResumeToLatex(sections: ResumeSection[]): string {
  const parts: string[] = [];
  
  // Add document preamble
  parts.push(getDocumentPreamble());
  parts.push('');
  
  // Process each section
  sections.forEach(section => {
    const sectionLatex = convertSectionToLatex(section);
    if (sectionLatex.trim()) {
      parts.push(sectionLatex);
    }
  });
  
  // Add document footer
  parts.push(getDocumentFooter());
  
  return parts.join('\n');
}

/**
 * Helper to render a detail with optional bold prefix for RenderCV-style bullets
 */
function renderDetailText(detail: string | { boldPrefix?: string; text?: string }): string {
  if (detail && typeof detail === 'object') {
    const anyD = detail as any;
    const prefix = typeof anyD.boldPrefix === 'string' && anyD.boldPrefix.trim()
      ? `\\textbf{${escapeLatex(anyD.boldPrefix)}}`
      : '';
    const body = typeof anyD.text === 'string' ? anyD.text : '';
    const bodyEscaped = escapeLatex(body);
    return prefix ? `${prefix} ${bodyEscaped}` : bodyEscaped;
  }
  return escapeLatex(String(detail ?? ''));
}

/**
 * Helper: render a two-column entry + highlights block in the RenderCV-style template
 */
/**
 * Helper: render a two-column entry + highlights block in the RenderCV-style template
 */
function renderTwoColEntryWithHighlights(item: ResumeItem): string {
  const rightLines: string[] = [];

  if (item.linkUrl) {
    const safeUrl = String(item.linkUrl).trim().replace(/[{}]/g, '');
    const label = (item.linkLabel || safeUrl)
      .replace(/^https?:\/\//i, '')
      .replace(/\/$/, '');
    // Use a single leading backslash in LaTeX (\textit), not a linebreak (\\textit)
    rightLines.push(
      `\\textit{\\href{\\detokenize{${safeUrl}}}{${escapeLatex(label)}}}`
    );
  }

  const title = escapeLatex(item.title || '');
  const rawSubtitle =
    item.subtitle ||
    (Array.isArray(item.technologies) && item.technologies.length > 0
      ? item.technologies.join(', ')
      : '');
  const subtitle = rawSubtitle ? escapeLatex(rawSubtitle) : '';

  // Build bullet list
  const bullets: string[] = [];
  if (Array.isArray(item.details)) {
    item.details.forEach((d) => {
      if (typeof d === 'string') {
        if (!d.trim()) return;
        // renderDetailText already handles escaping the content
        bullets.push(renderDetailText(d)); 
      } else if (d && typeof d === 'object') {
        const anyD = d as any;
        const hasContent =
          (typeof anyD.text === 'string' && anyD.text.trim()) ||
          (typeof anyD.boldPrefix === 'string' && anyD.boldPrefix.trim());
        if (!hasContent) return;
        // renderDetailText adds \textbf{} which is Raw LaTeX
        bullets.push(renderDetailText(d));
      }
    });
  }

  const lines: string[] = [];

  lines.push('\\begin{twocolentry}{');

  // Render location and date on separate italic lines, but join them with
  // a single \\ between entries so we never produce a leading \\textit
  // (which LaTeX would interpret as a linebreak + literal "textit" text).
  const locationText =
    item.location || (item.isRemote ? 'Remote' : '');
  if (locationText) {
    const displayLocation =
      item.isRemote && item.location && !/\bremote\b/i.test(item.location)
        ? `${item.location} (Remote)`
        : locationText;
    rightLines.push(`\\textit{${escapeLatex(displayLocation)}} \\`);
  }
  if (item.startDate) {
    const startEsc = escapeLatex(item.startDate);
    const endEsc = escapeLatex(item.isCurrent ? 'Present' : item.endDate || 'Present');
    rightLines.push(` \\textit{${startEsc} – ${endEsc}}`);
  }

  // If there is also a link line, it is already in rightLines; entries are
  // separated in the right column with a single \\ linebreak between them.
  lines.push(rightLines.join('\\ '));
  lines.push('}');
  lines.push(`    \\textbf{${title}}`);
  if (subtitle) {
    lines.push(`\\\\  \\textit{${subtitle}}`);
  }
  lines.push('\\end{twocolentry}');
  lines.push('\\begin{onecolentry}');

  if (bullets.length > 0) {
    lines.push('  \\begin{highlights}');
    bullets.forEach((b) => {
      // FIX: Remove escapeLatex(b). 'b' is already safe LaTeX from renderDetailText
      lines.push(`    \\item ${b}`); 
    });
    lines.push('  \\end{highlights}');
  }

  lines.push('  \\vspace{0.10 cm}');
  lines.push('\\end{onecolentry}');

  return lines.join('\n');
}
/**
 * Alternative: RenderCV-style article template with custom environments.
 *
 * Attribution:
 * - This section is inspired by RenderCV-style LaTeX structure patterns.
 * - Upstream reference: https://github.com/rendercv/rendercv
 * - License reference: MIT (see THIRD_PARTY_NOTICES.md)
 */
export function convertResumeToSimpleLatex(
  sections: ResumeSection[],
  options?: LatexOptions
): string {
  const parts: string[] = [];

  const contactSection = sections.find(
    (s) => s.layout === 'header' || s.id === 'contact' || /contact/i.test(s.title || '')
  );
  const contactItem = (contactSection && contactSection.items[0]) as
    | ResumeItem
    | undefined;

  const name = contactItem?.title || 'Your Name';

  const subtitle = contactItem?.subtitle || '';
  const fallbackEmailMatch = subtitle.match(
    /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/
  );

  const email = contactItem?.email || (fallbackEmailMatch ? fallbackEmailMatch[1] : '');
  const phone = contactItem?.phone || '';
  const location = contactItem?.location || '';
  const website = contactItem?.website || '';
  const linkedin = contactItem?.linkedin || '';
  const github = contactItem?.github || '';

  const contactLineParts = [email, phone, location, website, linkedin, github]
    .map((s) => String(s || '').trim())
    .filter(Boolean);
  const contactLine = contactLineParts.join(' | ');

  const nameLatex = escapeLatex(name);
  const contactLineLatex = escapeLatex(contactLine);

  // Compute font and margin adjustments
  const fontStep = options?.fontScale ?? 0;
  const marginStep = options?.marginScale ?? 0;

  const baseBodyFontPt = 10;
  const bodyFontPt = Math.max(7, Math.min(16, baseBodyFontPt + fontStep));
  const headerFontPt = Math.max(18, baseBodyFontPt * 2 + fontStep * 2);
  const contactFontPt = Math.max(7, baseBodyFontPt + fontStep);

  const baseTopCm = 1;
  const baseBottomCm = 1;
  const baseSideCm = 2;
  const marginDeltaCm = marginStep * 0.25;
  const topCm = baseTopCm; // keep top margin fixed
  const bottomCm = baseBottomCm; // keep bottom margin fixed
  const sideCm = Math.max(1, baseSideCm + marginDeltaCm); // only side margins change

  // Preamble based on the RenderCV-style template.
  // NOTE: We build this as a lines array to avoid JS template literal escape issues (e.g. \usepackage).
  const preambleLines: string[] = [
    `\\documentclass[${bodyFontPt}pt, letterpaper]{article}`,
    '',
    '% Packages:',
    '\\usepackage[',
    '    ignoreheadfoot,',
`    top=${topCm.toFixed(2)} cm,`,
    `    bottom=${bottomCm.toFixed(2)} cm,`,
    `    left=${sideCm.toFixed(2)} cm,`,
    `    right=${sideCm.toFixed(2)} cm,`,
    '    footskip=1.0 cm,',
    ']{geometry}',
    '\\usepackage{titlesec}',
    '\\usepackage{tabularx}',
    '\\usepackage{array}',
    '\\usepackage[dvipsnames]{xcolor}',
    '\\definecolor{primaryColor}{RGB}{0, 79, 144}',
    '\\usepackage{enumitem}',
    '\\usepackage{amsmath}',
    '\\usepackage{etoolbox}',
    '\\usepackage[',
    `    pdftitle={${nameLatex}'s CV},`,
    `    pdfauthor={${nameLatex}},`,
    '    pdfcreator={LaTeX with RenderCV},',
    '    colorlinks=true,',
    '    urlcolor=primaryColor',
    ']{hyperref}',
    '\\usepackage{calc}',
    '\\usepackage{changepage}',
    '\\usepackage{paracol}',
    '\\usepackage{ifthen}',
    '\\usepackage{needspace}',
    '\\usepackage{iftex}',
    '',
    '% Optional packages/files (safe on latexonline if missing)',
    '\\IfFileExists{bookmark.sty}{\\usepackage{bookmark}}{}',
    '\\IfFileExists{lastpage.sty}{\\usepackage{lastpage}}{}',
    '\\IfFileExists{eso-pic.sty}{\\usepackage[pscoord]{eso-pic}}{}',
    '\\IfFileExists{fontawesome5.sty}{\\usepackage{fontawesome5}}{}',
    '',
    '% Ensure that generated pdf is machine readable/ATS parsable:',
    '\\ifPDFTeX',
    '    \\IfFileExists{glyphtounicode.tex}{\\input{glyphtounicode}}{}',
    '    \\pdfgentounicode=1',
    '    % \\usepackage[T1]{fontenc} % this breaks sb2nov',
    '    \\usepackage[utf8]{inputenc}',
    '    \\IfFileExists{lmodern.sty}{\\usepackage{lmodern}}{}',
    '\\fi',
    '',
    '% Some settings:',
    '\\AtBeginEnvironment{adjustwidth}{\\partopsep0pt}',
    '\\pagestyle{empty}',
    '\\setcounter{secnumdepth}{0}',
    '\\setlength{\\parindent}{0pt}',
    '\\setlength{\\topskip}{0pt}',
    '\\setlength{\\columnsep}{0cm}',
    '\\makeatletter',
    '\\let\\ps@customFooterStyle\\ps@plain',
    '',
    '\\titleformat{\\section}{\\needspace{4\\baselineskip}\\bfseries\\large}{}{0pt}{}[\\vspace{1pt}\\titlerule]',
    '\\titlespacing{\\section}{-1pt}{0.2 cm}{0.2 cm}',
    '',
    '\\renewcommand\\labelitemi{$\\circ$}',
    '\\newenvironment{highlights}{',
    '    \\begin{itemize}[',
    '        topsep=0.10 cm,',
    '        parsep=0.10 cm,',
    '        partopsep=0pt,',
    '        itemsep=0pt,',
    '        leftmargin=0.4 cm + 10pt',
    '    ]',
    '}{',
    '    \\end{itemize}',
    '}',
    '',
    '\\newenvironment{highlightsforbulletentries}{',
    '    \\begin{itemize}[',
    '        topsep=0.10 cm,',
    '        parsep=0.10 cm,',
    '        partopsep=0pt,',
    '        itemsep=0pt,',
    '        leftmargin=10pt',
    '    ]',
    '}{',
    '    \\end{itemize}',
    '}',
    '',
    '\\newenvironment{onecolentry}{',
    '    \\begin{adjustwidth}{0.2 cm + 0.00001 cm}{0.2 cm + 0.00001 cm}',
    '}{',
    '    \\end{adjustwidth}',
    '}',
    '',
    '\\newenvironment{twocolentry}[2][]{',
    '    \\onecolentry',
    '    \\def\\secondColumn{#2}',
    '    \\setcolumnwidth{\\fill, 4.5 cm}',
    '    \\begin{paracol}{2}',
    '}{',
    '    \\switchcolumn \\raggedleft \\secondColumn',
    '    \\end{paracol}',
    '    \\endonecolentry',
    '}',
    '',
    '\\newenvironment{header}{',
    '    \\setlength{\\topsep}{0pt}\\par\\kern\\topsep\\centering\\linespread{1.5}',
    '}{',
    '    \\par\\kern\\topsep',
    '}',
    '',
    '\\begin{document}',
    '    \\newcommand{\\AND}{\\unskip',
    '        \\cleaders\\copy\\ANDbox\\hskip\\wd\\ANDbox',
    '        \\ignorespaces',
    '    }',
    '    \\newsavebox\\ANDbox',
    '    \\sbox\\ANDbox{}',
  ];

  parts.push(preambleLines.join('\n'));

  // Header block with name + contact line
  const contactLineBlock = contactLineLatex
    ? `\\textbf{\\fontsize{${contactFontPt} pt}{${contactFontPt} pt}\\selectfont ${contactLineLatex}}`
    : '';

  parts.push(`
\\begin{header}
    \\textbf{\\fontsize{${headerFontPt} pt}{${headerFontPt} pt}\\selectfont ${nameLatex}} \\\\
    ${contactLineBlock}
\\end{header}

\\vspace{0.2 cm}

`);

  // Render non-header sections
  sections.forEach((section) => {
    if (section === contactSection) return;
    if (section.sectionType === 'header' || section.layout === 'header' || section.id === 'contact') return;
    if (!section.items || section.items.length === 0) return;

    const sectionTitle = escapeLatex(section.title || '');
    const oneColKind = resolveOneColSectionKind(section);

    parts.push(`

\\section{${sectionTitle}}
`);

    if (oneColKind === 'summary') {
      section.items.forEach((item) => {
        extractSummaryLines(item, section.title)
          .filter(Boolean)
          .forEach((line) => {
            parts.push(`
\\begin{onecolentry}
    ${line}
\\end{onecolentry}
`);
          });
      });
      return;
    }

    if (oneColKind === 'skills') {
      section.items.forEach((item) => {
        extractSkillRows(item)
          .map(formatSkillRowLatex)
          .filter(Boolean)
          .forEach((rowText) => {
            parts.push(`
\\begin{onecolentry}
    ${rowText}
\\end{onecolentry}
`);
          });
      });
      return;
    }

    section.items.forEach((item) => {
      parts.push(renderTwoColEntryWithHighlights(item));
    });
  });

  parts.push('\\end{document}');

  return parts.join('\n');
}

/**
 * sb2nov-style template.
 * Closely matches the dense, professional layout popular on tech-resume posts:
 * centered name, pipe-separated contact line, ALL-CAPS section headers with
 * a horizontal rule, two-line entries (bold title + date, italic org + location),
 * and tight bullet points.
 */
export function convertResumeToSb2novLatex(
  sections: ResumeSection[],
  options?: LatexOptions
): string {
  const fontStep = options?.fontScale ?? 0;
  const marginStep = options?.marginScale ?? 0;

  const baseBodyFontPt = 10;
  const bodyFontPt = Math.max(7, Math.min(16, baseBodyFontPt + fontStep));
  const headerFontPt = Math.max(18, baseBodyFontPt * 2 + fontStep * 2);
  const contactFontPt = Math.max(7, baseBodyFontPt + fontStep);

  const baseTopCm = 1;
  const baseBottomCm = 1;
  const baseSideCm = 1.5;
  const marginDeltaCm = marginStep * 0.25;
  const sideCm = Math.max(0.8, baseSideCm + marginDeltaCm);

  const contactSection = sections.find(
    (s) => s.layout === 'header' || s.id === 'contact' || /contact|header/i.test(s.title || '')
  );
  const contactItem = (contactSection && contactSection.items[0]) as ResumeItem | undefined;

  const name = contactItem?.title || 'Your Name';
  const subtitle = contactItem?.subtitle || '';
  const fallbackEmailMatch = subtitle.match(
    /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/
  );

  const email = contactItem?.email || (fallbackEmailMatch ? fallbackEmailMatch[1] : '');
  const phone = contactItem?.phone || '';
  const location = contactItem?.location || '';
  const website = contactItem?.website || '';
  const linkedin = contactItem?.linkedin || '';
  const github = contactItem?.github || '';

  // Build contact line with pipe separators (matching screenshot style)
  const contactParts: string[] = [];
  if (email) contactParts.push(escapeLatex(email));
  if (linkedin) {
    const handle = linkedin.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    contactParts.push(escapeLatex(handle));
  }
  if (phone) contactParts.push(escapeLatex(phone));
  if (github) {
    const handle = github.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    contactParts.push(escapeLatex(handle));
  }
  if (website) contactParts.push(escapeLatex(website));
  if (location) contactParts.push(escapeLatex(location));

  const contactLine = contactParts.join(' $|$ ');
  const nameLatex = escapeLatex(name);

  const parts: string[] = [];

  // --- Preamble ---
  parts.push(`\\documentclass[${bodyFontPt}pt, letterpaper]{article}`);
  parts.push('');
  parts.push('\\usepackage[');
  parts.push('  ignoreheadfoot,');
  parts.push(`  top=${baseTopCm.toFixed(2)}cm,`);
  parts.push(`  bottom=${baseBottomCm.toFixed(2)}cm,`);
  parts.push(`  left=${sideCm.toFixed(2)}cm,`);
  parts.push(`  right=${sideCm.toFixed(2)}cm,`);
  parts.push('  footskip=1.0cm');
  parts.push(']{geometry}');
  parts.push('\\usepackage[utf8]{inputenc}');
  parts.push('\\usepackage{tabularx}');
  parts.push('\\usepackage{enumitem}');
  parts.push('\\usepackage[dvipsnames]{xcolor}');
  parts.push('\\usepackage{titlesec}');
  parts.push('\\usepackage{hyperref}');
  parts.push('\\hypersetup{colorlinks=true, urlcolor=MidnightBlue}');
  parts.push('');
  parts.push('\\pagestyle{empty}');
  parts.push('\\setcounter{secnumdepth}{0}');
  parts.push('\\setlength{\\parindent}{0pt}');
  parts.push('');
  // Section headers: small-caps bold, horizontal rule underneath
  parts.push('\\titleformat{\\section}{\\vspace{-4pt}\\scshape\\raggedright\\large\\bfseries}{}{0em}{}[\\color{black}\\titlerule\\vspace{-2pt}]');
  parts.push('\\titlespacing{\\section}{0pt}{6pt}{4pt}');
  parts.push('');
  // Tight bullet list
  parts.push('\\setlist[itemize]{leftmargin=0.15in, topsep=0pt, itemsep=1pt, parsep=2pt}');
  parts.push('\\renewcommand\\labelitemi{$\\vcenter{\\hbox{\\tiny$\\bullet$}}$}');
  parts.push('');
  // Font size override
  parts.push(`\\AtBeginDocument{\\fontsize{${bodyFontPt}pt}{${Math.max(bodyFontPt + 2, Math.round(bodyFontPt * 1.2))}pt}\\selectfont}`);
  parts.push('');
  parts.push('\\begin{document}');
  parts.push('');

  // --- Header: centered name + contact line ---
  parts.push('\\begin{center}');
  parts.push(`  {\\fontsize{${headerFontPt}pt}{${headerFontPt}pt}\\selectfont\\textbf{${nameLatex}}} \\\\[4pt]`);
  if (contactLine) {
    parts.push(`  {\\fontsize{${contactFontPt}pt}{${contactFontPt}pt}\\selectfont ${contactLine}}`);
  }
  parts.push('\\end{center}');
  parts.push('\\vspace{-2pt}');
  parts.push('');

  // --- Body sections ---
  sections.forEach((section) => {
    if (section === contactSection) return;
    if (section.sectionType === 'header' || section.layout === 'header' || section.id === 'contact') return;
    if (!section.items || section.items.length === 0) return;

    const sectionTitle = escapeLatex(section.title || '');
    const oneColKind = resolveOneColSectionKind(section);

    parts.push(`\\section{${sectionTitle}}`);

    if (oneColKind === 'summary') {
      const summaryLines: string[] = [];
      section.items.forEach((item) => {
        summaryLines.push(...extractSummaryLines(item, section.title).filter(Boolean));
      });
      if (summaryLines.length > 0) {
        parts.push(summaryLines.join(' \\\\\n'));
      }
      parts.push('');
      return;
    }

    if (oneColKind === 'skills') {
      const skillLines: string[] = [];
      section.items.forEach((item) => {
        extractSkillRows(item).forEach((row) => {
          const formatted = formatSkillRowLatex(row);
          if (formatted) skillLines.push(formatted);
        });
      });
      if (skillLines.length > 0) {
        parts.push(skillLines.join(' \\\\\n'));
      }
      parts.push('');
      return;
    }

    // Standard entries
    section.items.forEach((item) => {
      parts.push(renderSb2novEntry(item));
    });

    parts.push('');
  });

  parts.push('\\end{document}');
  return parts.join('\n');
}

function renderSb2novEntry(item: ResumeItem): string {
  const title = escapeLatex(item.title || '');
  const rawSubtitle =
    item.subtitle ||
    (Array.isArray(item.technologies) && item.technologies.length > 0
      ? item.technologies.join(', ')
      : '');
  const subtitle = rawSubtitle ? escapeLatex(rawSubtitle) : '';
  const rawLocation = item.location || (item.isRemote ? 'Remote' : '');
  const displayLocation =
    item.isRemote && item.location && !/\bremote\b/i.test(item.location)
      ? `${item.location} (Remote)`
      : rawLocation;
  const location = displayLocation ? escapeLatex(displayLocation) : '';

  const dateRange = item.startDate
    ? `${escapeLatex(item.startDate)} -- ${escapeLatex(item.isCurrent ? 'Present' : item.endDate || 'Present')}`
    : '';

  const lines: string[] = [];

  // Line 1: bold title (left) + date (right)
  lines.push('\\begin{tabularx}{\\textwidth}{@{}X r@{}}');
  lines.push(`  \\textbf{${title}} & ${dateRange} \\\\`);

  // Line 2: italic subtitle (left) + italic location (right) — only if at least one is present
  const hasSecondLine = subtitle || location;
  if (hasSecondLine) {
    const leftPart = subtitle ? `\\textit{${subtitle}}` : '';
    const rightPart = location ? `\\textit{${location}}` : '';
    lines.push(`  ${leftPart} & ${rightPart} \\\\`);
  }

  lines.push('\\end{tabularx}');
  lines.push(hasSecondLine ? '\\vspace{1pt}' : '\\vspace{-7pt}');

  // Bullets
  const bullets: string[] = [];

  if (item.linkUrl) {
    const safeUrl = String(item.linkUrl).trim().replace(/[{}]/g, '');
    const label = (item.linkLabel || safeUrl)
      .replace(/^https?:\/\//i, '')
      .replace(/\/$/, '');
    bullets.push(`\\href{\\detokenize{${safeUrl}}}{${escapeLatex(label)}}`);
  }

  if (Array.isArray(item.details)) {
    item.details.forEach((d) => {
      if (typeof d === 'string') {
        if (!d.trim()) return;
        bullets.push(renderDetailText(d));
        return;
      }
      if (d && typeof d === 'object') {
        const anyD = d as any;
        const hasContent =
          (typeof anyD.text === 'string' && anyD.text.trim()) ||
          (typeof anyD.boldPrefix === 'string' && anyD.boldPrefix.trim());
        if (!hasContent) return;
        bullets.push(renderDetailText(d));
      }
    });
  }

  if (bullets.length > 0) {
    lines.push('\\begin{itemize}');
    bullets.forEach((b) => lines.push(`  \\item ${b}`));
    lines.push('\\end{itemize}');
  }

  lines.push('\\vspace{4pt}');
  return lines.join('\n');
}

function normalizeSocialHandle(raw: string, kind: 'linkedin' | 'github'): string {
  const value = String(raw || '').trim();
  if (!value) return '';

  // Strip scheme and trailing slashes
  const noScheme = value.replace(/^https?:\/\//i, '').replace(/\/+$/, '');

  if (kind === 'linkedin') {
    // linkedin.com/in/handle -> handle
    const match = noScheme.match(/linkedin\.com\/in\/([^/?#]+)/i);
    if (match && match[1]) return match[1];
    // linkedin.com/company/handle -> handle
    const companyMatch = noScheme.match(/linkedin\.com\/company\/([^/?#]+)/i);
    if (companyMatch && companyMatch[1]) return companyMatch[1];
  }

  if (kind === 'github') {
    // github.com/handle -> handle
    const match = noScheme.match(/github\.com\/([^/?#]+)/i);
    if (match && match[1]) return match[1];
  }

  // If they already typed a username, keep it.
  // Also strip a leading @ if present.
  return noScheme.replace(/^@/, '');
}

function renderModernCvEntry(item: ResumeItem): string {
  const title = escapeLatex(item.title || '');
  const rawSubtitle =
    item.subtitle ||
    (Array.isArray(item.technologies) && item.technologies.length > 0
      ? item.technologies.join(', ')
      : '');
  const subtitle = rawSubtitle ? escapeLatex(rawSubtitle) : '';
  const rawLocation = item.location || (item.isRemote ? 'Remote' : '');
  const displayLocation =
    item.isRemote && item.location && !/\bremote\b/i.test(item.location)
      ? `${item.location} (Remote)`
      : rawLocation;
  const location = escapeLatex(displayLocation);

  const dateRange = item.startDate
    ? `${escapeLatex(item.startDate)} -- ${escapeLatex(item.isCurrent ? 'Present' : item.endDate || 'Present')}`
    : '';

  const bullets: string[] = [];

  if (item.linkUrl) {
    const safeUrl = String(item.linkUrl).trim().replace(/[{}]/g, '');
    const label = (item.linkLabel || safeUrl)
      .replace(/^https?:\/\//i, '')
      .replace(/\/$/, '');
    bullets.push(`\\href{\\detokenize{${safeUrl}}}{${escapeLatex(label)}}`);
  }

  if (Array.isArray(item.details)) {
    item.details.forEach((d) => {
      if (typeof d === 'string') {
        if (!d.trim()) return;
        bullets.push(renderDetailText(d));
        return;
      }
      if (d && typeof d === 'object') {
        const anyD = d as any;
        const hasContent =
          (typeof anyD.text === 'string' && anyD.text.trim()) ||
          (typeof anyD.boldPrefix === 'string' && anyD.boldPrefix.trim());
        if (!hasContent) return;
        bullets.push(renderDetailText(d));
      }
    });
  }

  const bodyLines: string[] = [];

  if (bullets.length > 0) {
    bodyLines.push('\\begin{itemize}');
    bullets.forEach((b) => bodyLines.push(`  \\item ${b}`));
    bodyLines.push('\\end{itemize}');
  }

  const body = bodyLines.join('\n');

  // moderncv: \\cventry{years}{job title}{employer}{location}{optional}{description}
  // We leave the 5th argument blank.
  return [
    `\\cventry{${dateRange}}{${title}}{${subtitle}}{${location}}{}{%`,
    body ? `  ${body}` : '',
    `}`,
  ]
    .filter(Boolean)
    .join('\n');
}

interface SkillRow {
  label: string;
  value: string;
  hasLineLabel?: boolean;
}

function cleanSkillLabel(raw?: string): string {
  return (raw || '').trim().replace(/:+\s*$/, '').trim();
}

function isSkillPlaceholderText(raw: string): boolean {
  const trimmed = raw.trim();
  return !trimmed || /^Skill Area:\s*Add /i.test(trimmed);
}

function resolveOneColSectionKind(section: ResumeSection): 'skills' | 'summary' | null {
  if (section.sectionType === 'skills') return 'skills';
  if (section.sectionType === 'summary') return 'summary';
  if (
    section.sectionType === 'experience' ||
    section.sectionType === 'education' ||
    section.sectionType === 'projects'
  ) {
    return null;
  }

  if (section.id === 'skills') return 'skills';
  if (section.id === 'summary') return 'summary';

  if (section.layout === 'onecol') {
    if (/\b(summary|profile|objective|about)\b/i.test(section.title || '')) {
      return 'summary';
    }
    return 'skills';
  }

  return null;
}

function parseDetailSkillRow(detail: unknown): SkillRow | null {
  if (typeof detail === 'string') {
    const trimmed = detail.trim();
    if (isSkillPlaceholderText(trimmed)) return null;
    const colonIdx = trimmed.indexOf(':');
    if (
      colonIdx > 0 &&
      colonIdx <= 40 &&
      !trimmed.slice(0, colonIdx).includes('://')
    ) {
      const candidateLabel = cleanSkillLabel(trimmed.slice(0, colonIdx));
      const candidateValue = trimmed.slice(colonIdx + 1).trim();
      if (candidateLabel && candidateValue) {
        return { label: candidateLabel, value: candidateValue, hasLineLabel: true };
      }
    }
    return { label: '', value: trimmed, hasLineLabel: false };
  }

  if (detail && typeof detail === 'object') {
    const anyD = detail as Record<string, unknown>;
    const rawPrefix = typeof anyD.boldPrefix === 'string' ? anyD.boldPrefix.trim() : '';
    const rawText = typeof anyD.text === 'string' ? anyD.text.trim() : '';
    const combinedCheck = `${rawPrefix} ${rawText}`.trim();
    if (isSkillPlaceholderText(combinedCheck)) return null;

    const cleanPrefix = cleanSkillLabel(rawPrefix);
    if (cleanPrefix && rawText) {
      return { label: cleanPrefix, value: rawText, hasLineLabel: true };
    }
    if (cleanPrefix && !rawText) {
      return { label: cleanPrefix, value: '', hasLineLabel: true };
    }
    if (rawText) {
      return parseDetailSkillRow(rawText);
    }
  }

  return null;
}

function extractSkillRows(item: ResumeItem): SkillRow[] {
  const itemLabel = cleanSkillLabel(item.title);
  const explicitSkills = Array.isArray(item.skills)
    ? item.skills.map((s) => String(s || '').trim()).filter(Boolean)
    : [];

  const details = Array.isArray(item.details) ? item.details : [];
  const parsedDetailRows = details
    .map((d) => parseDetailSkillRow(d))
    .filter((row): row is SkillRow => row !== null);

  const hasPerLineLabels = parsedDetailRows.some((r) => r.hasLineLabel);

  // Preserve per-line sub-categories (e.g. "Languages: Go, Rust", "Tools: Docker, AWS")
  // even if `item.skills` was also populated.
  if (parsedDetailRows.length > 0 && hasPerLineLabels) {
    const rows: SkillRow[] = parsedDetailRows.map((row) => ({
      label: row.label,
      value: row.value,
    }));

    if (explicitSkills.length > 0) {
      const covered = new Set<string>();
      for (const row of parsedDetailRows) {
        row.value
          .split(/[,;|•\n]+/)
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean)
          .forEach((t) => covered.add(t));
      }
      const extraSkills = explicitSkills.filter((s) => !covered.has(s.toLowerCase()));
      if (extraSkills.length > 0) {
        const existingLabels = new Set(rows.map((r) => r.label.toLowerCase()).filter(Boolean));
        const extraLabel =
          itemLabel &&
          itemLabel.toLowerCase() !== 'skills' &&
          !existingLabels.has(itemLabel.toLowerCase())
            ? itemLabel
            : 'Additional Skills';
        rows.push({ label: extraLabel, value: extraSkills.join(', ') });
      }
    }

    return rows;
  }

  // Prefer structured skills tags when no per-line category details exist.
  if (explicitSkills.length > 0) {
    return [{ label: itemLabel, value: explicitSkills.join(', ') }];
  }

  // Unlabeled detail lines under a single category title join into one clean comma-separated row.
  if (parsedDetailRows.length > 0) {
    const values = parsedDetailRows.map((r) => r.value).filter(Boolean);
    if (values.length > 0) {
      return [{ label: itemLabel, value: values.join(', ') }];
    }
  }

  if (itemLabel) {
    return [{ label: itemLabel, value: '' }];
  }

  return [];
}

function formatSkillRowLatex(row: SkillRow): string {
  const label = row.label ? escapeLatex(row.label) : '';
  const value = row.value ? escapeLatex(row.value) : '';
  if (label && value) {
    return `\\textbf{${label}:} ${value}`;
  }
  if (value) {
    return value;
  }
  if (label) {
    return `\\textbf{${label}}`;
  }
  return '';
}

function extractSummaryLines(item: ResumeItem, sectionTitle?: string): string[] {
  const details = Array.isArray(item.details) ? item.details : [];
  const lines = details
    .map((d) => {
      if (typeof d === 'string') return d.trim() ? renderDetailText(d) : '';
      if (d && typeof d === 'object') return renderDetailText(d);
      return '';
    })
    .filter(Boolean);

  const heading = cleanSkillLabel(item.title);
  const cleanSectionTitle = cleanSkillLabel(sectionTitle);
  const showHeading =
    Boolean(heading) &&
    heading.toLowerCase() !== cleanSectionTitle.toLowerCase();

  if (lines.length === 0) {
    return heading ? [escapeLatex(heading)] : [];
  }

  if (showHeading) {
    lines[0] = `\\textbf{${escapeLatex(heading)}:} ${lines[0]}`;
  }

  return lines;
}

function renderModernCvSkillItems(item: ResumeItem): string[] {
  const rows = extractSkillRows(item);
  if (rows.length === 0) return [];
  return rows.map((row) => `\\cvitem{${escapeLatex(row.label)}}{${escapeLatex(row.value)}}`);
}

function renderModernCvSummaryItem(item: ResumeItem, sectionTitle?: string): string[] {
  const details = Array.isArray(item.details) ? item.details : [];
  const lines = details
    .map((d) => {
      if (typeof d === 'string') return d.trim() ? renderDetailText(d) : '';
      if (d && typeof d === 'object') return renderDetailText(d);
      return '';
    })
    .filter(Boolean);

  const heading = cleanSkillLabel(item.title);
  const cleanSectionTitle = cleanSkillLabel(sectionTitle);
  const label =
    heading && heading.toLowerCase() !== cleanSectionTitle.toLowerCase() ? heading : '';

  if (lines.length === 0) {
    return label ? [`\\cvitem{}{${escapeLatex(label)}}`] : [];
  }

  return [`\\cvitem{${escapeLatex(label)}}{${lines.join('\\newline ')}}`];
}

/**
 * ModernCV-based template (single-column, classic style).
 * Uses structured contact fields when available.
 *
 * Attribution:
 * - Uses the `moderncv` LaTeX class conventions.
 * - Upstream reference: https://github.com/moderncv/moderncv
 * - License reference: LPPL 1.3c (see THIRD_PARTY_NOTICES.md)
 */
export function convertResumeToModernCvLatex(
  sections: ResumeSection[],
  options?: LatexOptions
): string {
  const fontStep = options?.fontScale ?? 0;
  const marginStep = options?.marginScale ?? 0;

  const fontPt = fontStep <= -1 ? 10 : fontStep >= 1 ? 12 : 11;

  const baseTopCm = 1;
  const baseBottomCm = 1;
  const baseSideCm = 2;
  const marginDeltaCm = marginStep * 0.25;
  const sideCm = Math.max(1, baseSideCm + marginDeltaCm);

  const contactSection = sections.find(
    (s) => s.layout === 'header' || s.id === 'contact' || /contact|header/i.test(s.title || '')
  );
  const contactItem = (contactSection && contactSection.items[0]) as ResumeItem | undefined;

  const name = contactItem?.title || 'Your Name';
  const subtitle = contactItem?.subtitle || '';

  const fallbackEmailMatch = subtitle.match(
    /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/
  );
  const fallbackPhoneMatch = subtitle.match(
    /\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})/
  );

  const email = contactItem?.email || (fallbackEmailMatch ? fallbackEmailMatch[1] : '');
  const phone = contactItem?.phone || (fallbackPhoneMatch ? fallbackPhoneMatch[0] : '');
  const location = contactItem?.location || '';
  const website = contactItem?.website || '';
  const linkedin = contactItem?.linkedin || '';
  const github = contactItem?.github || '';

  const parts: string[] = [];

  parts.push(`\\documentclass[${fontPt}pt,letterpaper,sans]{moderncv}`);
  parts.push('');
  parts.push('% ModernCV theme');
  parts.push('\\moderncvstyle{classic}');
  parts.push('\\moderncvcolor{blue}');
  parts.push('');
  parts.push('% Character encoding');
  parts.push('\\usepackage[utf8]{inputenc}');
  parts.push('');
  parts.push('% Page geometry');
  parts.push('\\usepackage[');
  parts.push(`  top=${baseTopCm.toFixed(2)}cm,`);
  parts.push(`  bottom=${baseBottomCm.toFixed(2)}cm,`);
  parts.push(`  left=${sideCm.toFixed(2)}cm,`);
  parts.push(`  right=${sideCm.toFixed(2)}cm`);
  parts.push(']{geometry}');
  parts.push('');
  parts.push('% Better bullet spacing');
  parts.push('\\usepackage{enumitem}');
  parts.push('\\setlist[itemize]{leftmargin=*, topsep=2pt, itemsep=1pt}');
  parts.push('');
  parts.push(`\\name{${escapeLatex(name)}}{}`);
  if (email) parts.push(`\\email{${escapeLatex(email)}}`);
  if (phone) parts.push(`\\phone[mobile]{${escapeLatex(phone)}}`);
  if (website) parts.push(`\\homepage{${escapeLatex(website)}}`);

  const linkedinHandle = normalizeSocialHandle(linkedin, 'linkedin');
  const githubHandle = normalizeSocialHandle(github, 'github');
  if (linkedinHandle) parts.push(`\\social[linkedin]{${escapeLatex(linkedinHandle)}}`);
  if (githubHandle) parts.push(`\\social[github]{${escapeLatex(githubHandle)}}`);

  if (location) {
    // moderncv address is (street)(city)(country). We map location to the city field.
    parts.push(`\\address{}{${escapeLatex(location)}}{}`);
  }

  parts.push('');
  parts.push('\\begin{document}');
  parts.push('\\makecvtitle');
  parts.push('');

  // Render remaining sections
  sections.forEach((section) => {
    if (section === contactSection) return;
    if (section.sectionType === 'header' || section.layout === 'header' || section.id === 'contact') return;
    if (!section.items || section.items.length === 0) return;

    parts.push(`\\section{${escapeLatex(section.title || '')}}`);
    parts.push('');

    const oneColKind = resolveOneColSectionKind(section);

    if (oneColKind === 'summary') {
      section.items.forEach((item) => {
        renderModernCvSummaryItem(item, section.title).forEach((cvLine) => {
          parts.push(cvLine);
          parts.push('');
        });
      });
      return;
    }

    if (oneColKind === 'skills') {
      section.items.forEach((item) => {
        renderModernCvSkillItems(item).forEach((cvLine) => {
          parts.push(cvLine);
          parts.push('');
        });
      });
      return;
    }

    section.items.forEach((item) => {
      parts.push(renderModernCvEntry(item));
      parts.push('');
    });
  });

  parts.push('\\end{document}');

  return parts.join('\n');
}
