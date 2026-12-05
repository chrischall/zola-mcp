/**
 * Context-group hints, published on each tool as `_meta.mint` (the mcp-host
 * context-groups contract). The vocabulary and the builder live in
 * `@chrischall/mcp-utils/mint`; the brief-view rung in `@chrischall/mcp-utils`.
 *
 * Zola holds ONE wedding per account, so there is no listable set of subjects
 * (no children, properties or systems) and no tool declares `subject`. None of
 * the canonical reads takes a date range, so none declares `when` either.
 */
import { mintMeta } from '@chrischall/mcp-utils/mint';

/** `_meta` for a Zola tool: every tool here is in the `family` group. */
export const familyMeta = mintMeta('family');
