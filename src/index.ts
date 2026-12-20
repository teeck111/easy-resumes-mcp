#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { authenticate } from './supabase.js';
import * as tools from './tools.js';

const server = new McpServer({
  name: 'easy-resumes',
  version: '1.0.0',
});

// --- Tool registrations ---

server.tool(
  'list_versions',
  'List all resume versions (id and name)',
  {},
  async () => {
    const result = await tools.listVersions();
    return { content: [{ type: 'text', text: result }] };
  }
);

server.tool(
  'get_resume',
  'Get the full resume data (sections and items) for a version. Defaults to the first/main version if no version_id is provided.',
  { version_id: z.string().optional().describe('Resume version ID (omit for main version)') },
  async ({ version_id }) => {
    const result = await tools.getResume(version_id);
    return { content: [{ type: 'text', text: result }] };
  }
);

server.tool(
  'create_version',
  'Create a brand new resume version with the given name and sections. Does NOT modify any existing versions.',
  {
    name: z.string().describe('Name for the new resume version'),
    sections: z
      .array(
        z.object({
          title: z.string().describe('Section title (e.g. "Experience", "Education")'),
          layout: z.enum(['header', 'entries', 'onecol']).optional().default('entries').describe('Section layout'),
          items: z
            .array(z.record(z.string(), z.any()))
            .optional()
            .default([])
            .describe('Array of items in the section'),
        })
      )
      .describe('Sections with items for the new resume'),
  },
  async ({ name, sections }) => {
    const result = await tools.createVersion(name, sections);
    return { content: [{ type: 'text', text: result }] };
  }
);

server.tool(
  'download_pdf',
  'Compile the resume to PDF via LaTeX and save to disk. Requires an active base or premium subscription.',
  {
    template: z
      .enum(['rendercv', 'moderncv', 'sb2nov'])
      .optional()
      .default('rendercv')
      .describe('LaTeX template to use'),
    version_id: z.string().optional().describe('Resume version ID (omit for main version)'),
    output_path: z.string().optional().describe('File path to save the PDF (defaults to ~/Downloads/<version_name>.pdf)'),
  },
  async ({ template, version_id, output_path }) => {
    const result = await tools.downloadPdf(template, version_id, output_path);
    return { content: [{ type: 'text', text: result }] };
  }
);

// --- Start ---

async function main() {
  // Authenticate with Supabase before accepting connections
  await authenticate();

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
