# CLAUDE.md

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

---

## Project rules (MarketView)

- Each release: bump APP_VERSION (js/app.js), VERSION in sw.js, version.json (with history entry) and README.
- Verify: `node --check` on every changed JS file, run all tests in tests/, smoke at 390px, then fetch the live version.json before calling it live.
- js/app.js is split into js/app/ with lazy loading (js/app/lazy.js). New code goes in startup files or uses need()/stand-ins.
- Fonts are bundled locally (css/fonts/), with no external CDNs, so the app works offline.
- Gains stay green and losses stay red in every theme.
- UI rules (every release):
  1. New dot: every item new in a release (themes, options, actions, blocks) shows a small "new" dot until the user opens or uses it once. List the ids in `NEW_IDS` / `NEW_THEMES` (js/app/common.js); use `newDot(id)` and `data-seen="id"` or `markSeen(id)`. Seen state is per id in local settings (`fp_seen_new`).
  2. Blocks: big collections are split into blocks that stay closed until tapped (`blockHtml`), e.g. the theme picker ("New themes" for the latest releases, "Older themes"), long settings groups, version history.
  3. Holdings lists stay open but compact: the main long lists (Home, Holdings / Stocks / Funds, FDs, each member's folder) sit in a short fixed-height box that scrolls inside, with a side arrow that expands to the full list and collapses again (`cboxHtml`). Small lists are left as they are.
