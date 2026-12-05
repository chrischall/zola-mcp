// The built artifacts boot and serve tools over stdio with no credentials:
// dist/index.js (the npm bin) and dist/bundle.js (the .mcpb entry, run from a
// directory with no node_modules). Credentials resolve lazily on first use.
import { join } from 'node:path';
import { defineServerBootSuite } from '@chrischall/mcp-utils/test';

defineServerBootSuite({
  root: join(import.meta.dirname, '..'),
  minTools: 70,
  mustInclude: ['zola_healthcheck', 'list_events', 'list_inquiries', 'get_budget'],
  blankEnv: ['ZOLA_REFRESH_TOKEN', 'ZOLA_SESSION_TOKEN'],
  env: { ZOLA_DISABLE_FETCHPROXY: '1', ZOLA_TOKEN_CACHE: 'false' },
});
