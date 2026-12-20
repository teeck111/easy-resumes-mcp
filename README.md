# easy-resumes-mcp

[![Glama MCP Server](https://glama.ai/mcp/servers/teeck111/easy-resumes-mcp/badges/score.svg)](https://glama.ai/mcp/servers/teeck111/easy-resumes-mcp)

MCP server for [Easy Resumes](https://www.easy-resumes.com): let Claude, Cursor, Windsurf, VS Code, Gemini CLI, and Warp read your resume versions, create non-destructive tailored versions, and export compiled LaTeX PDFs.

Full setup guide and example prompts: [www.easy-resumes.com/mcp/](https://www.easy-resumes.com/mcp/)

## Try and Inspect on Glama

Browse the server's tools, check its quality score, or test it online in [Glama's MCP Inspector](https://glama.ai/mcp/servers/teeck111/easy-resumes-mcp):

<a href="https://glama.ai/mcp/servers/teeck111/easy-resumes-mcp">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/teeck111/easy-resumes-mcp/card.svg" alt="Easy Resumes MCP server" />
</a>

## Option 1: Remote HTTP Server (OAuth, No Install)

Best for **Claude.ai Custom Connectors** and HTTP-capable MCP clients (no Node.js required):

```text
https://nldpbxwszofkbzbmchrc.supabase.co/functions/v1/mcp
```

Or in JSON-based MCP configs:

```json
{
  "mcpServers": {
    "easy-resumes": {
      "type": "http",
      "url": "https://nldpbxwszofkbzbmchrc.supabase.co/functions/v1/mcp"
    }
  }
}
```

## Option 2: Local Node.js (`npx`)

No manual install needed. Add this to your AI tool's MCP config (requires Node.js 18+):

```json
{
  "mcpServers": {
    "easy-resumes": {
      "command": "npx",
      "args": ["-y", "easy-resumes-mcp"],
      "env": {
        "EASY_RESUMES_EMAIL": "your-email@example.com",
        "EASY_RESUMES_PASSWORD": "your-password"
      }
    }
  }
}
```

Use your Easy Resumes account credentials. Do not have one yet? Sign up free at [www.easy-resumes.com](https://www.easy-resumes.com).

## Config Locations by Tool

| Tool | Config File |
|------|------------|
| Claude Desktop | `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) |
| Cursor | `~/.cursor/mcp.json` |
| VS Code | `.vscode/mcp.json` (uses `"servers"` instead of `"mcpServers"`) |
| Windsurf | `~/.codeium/windsurf/mcp_config.json` |
| Gemini CLI | `~/.gemini/settings.json` |
| Warp | Settings -> Agents -> MCP servers |

## Available Tools

By design, there is no destructive overwrite or delete tool. AI assistants can read your Main Resume and create a brand-new tailored version without modifying existing versions.

| Tool | Description | Plan Needed |
|------|-------------|-------------|
| `list_versions` | List all saved resume versions (`id`, `name`, `isMain`) | Free |
| `get_resume` | Get full structured sections, items, and canonical JSON (defaults to Main Resume) | Free |
| `create_version` | Create a brand-new tailored resume version without modifying existing versions | Free |
| `download_pdf` | Compile a resume version to PDF via LaTeX (`rendercv`, `sb2nov`, or `moderncv`) | Base ($5/month) |

## Environment Variables (Local `npx` Mode)

| Variable | Required | Description |
|----------|----------|-------------|
| `EASY_RESUMES_EMAIL` | Yes | Your Easy Resumes account email |
| `EASY_RESUMES_PASSWORD` | Yes | Your Easy Resumes account password |

## Requirements

- Node.js 18+ (for local `npx` mode; not needed for Remote HTTP OAuth)

## License

MIT
