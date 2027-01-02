// The built artifacts boot and serve tools over stdio with no credentials:
// dist/index.js (the npm bin) and dist/bundle.js (the .mcpb entry, run from a
// directory with no node_modules). Credentials resolve lazily on first use.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { defineServerBootSuite, ensureBuilt } from '@chrischall/mcp-utils/test';

defineServerBootSuite({
  root: join(import.meta.dirname, '..'),
  minTools: 70,
  mustInclude: ['zola_healthcheck', 'list_events', 'list_inquiries', 'get_budget'],
  blankEnv: ['ZOLA_REFRESH_TOKEN', 'ZOLA_SESSION_TOKEN'],
  env: { ZOLA_DISABLE_FETCHPROXY: '1', ZOLA_TOKEN_CACHE: 'false' },
});

// The suite above runs the bin with `node`; npx executes it directly, which
// needs a shebang in the built file.
describe('the built npm bin', () => {
  const root = join(import.meta.dirname, '..');
  beforeAll(() => ensureBuilt(root));

  it('starts with a node shebang', () => {
    expect(readFileSync(join(root, 'dist/index.js'), 'utf8').split('\n')[0]).toBe('#!/usr/bin/env node');
  });
});
