import { defineFleetConfig } from '@chrischall/mcp-utils/test/vitest';

// v8 coverage for `npm run test:coverage`; no threshold is enforced here.
export default defineFleetConfig({ test: { coverage: { provider: 'v8' } } });
