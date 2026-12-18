/**
 * Context-group hints, published on each tool as `_meta.mint` (the mcp-host
 * context-groups contract). The vocabulary and the builder live in
 * `@chrischall/mcp-utils/mint`; the brief-view rung in `@chrischall/mcp-utils`.
 *
 * Zola holds ONE wedding per account, so there is no listable set of subjects
 * (no children, properties or systems) and no tool declares `subject`.
 *
 * `list_events` and `get_budget` are ranged: their items have a day, so they
 * take `start` / `end` and declare `when`. `list_inquiries` is standing: what's
 * new means unread or latest, whatever the range, so it declares no `when`.
 * `tests/mint-hints.test.ts` records the decision for each.
 */
import { mintMeta } from '@chrischall/mcp-utils/mint';

/** `_meta` for a Zola tool: every tool here is in the `family` group. */
export const familyMeta = mintMeta('family');
