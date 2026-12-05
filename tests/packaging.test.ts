// Packaging invariants, checked by the shared kit (`@chrischall/mcp-utils/test`):
// package.json / plugin.json / .mcp.json / server.json / manifest.json shape,
// manifest.json `tools` against the registered set (a tool missing there is
// invisible to the .mcpb and any hosted allowlist — fleet-audit #1149), and the
// release-please extra-files against every version-bearing file.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkManifestRoster, checkPackaging, checkReleaseFiles, listRegisteredTools } from '@chrischall/mcp-utils/test';
import { client } from '../src/client.js';
import { TOOL_REGISTRARS } from '../src/tools/index.js';

const root = join(import.meta.dirname, '..');

describe('packaging', () => {
  it('package, plugin, .mcp.json, server.json and manifest.json pass the fleet checks', () => {
    expect(checkPackaging({ root })).toEqual([]);
  });

  it('manifest.json lists exactly the registered tools, each with a description', async () => {
    const registered = await listRegisteredTools(TOOL_REGISTRARS.map((register) => (server) => register(server, client)));
    expect(checkManifestRoster({ root, registered })).toEqual([]);
  });

  it('release-please bumps every version-bearing file', () => {
    expect(checkReleaseFiles({ root, versionFiles: ['src/version.ts'] })).toEqual([]);
  });

  it('the plugin passes only the refresh token through to the server', () => {
    const config = JSON.parse(readFileSync(join(root, '.mcp.json'), 'utf8')) as {
      mcpServers: Record<string, { env?: Record<string, string> }>;
    };
    expect(config.mcpServers.zola?.env).toEqual({ ZOLA_REFRESH_TOKEN: '${ZOLA_REFRESH_TOKEN}' });
  });
});
