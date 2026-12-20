<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- BPMN model files live in `public/models/` and are fetched and parsed in the browser (`src/lib/models.ts`); keep them out of JS bundles so SSR memory stays small.
- Diagrams render with `bpmn-js` NavigatedViewer, imported only via `React.lazy` behind `<ClientOnly>` (`src/components/demo/bpmn-viewer.tsx`) because it touches the DOM at import time.
- Lane highlighting uses `findExactLaneMatches` in `src/lib/bpmn-model.ts`: equality of `canonicalLabel` (whitespace collapsed, case-insensitive, known source typos in `LANE_LABEL_TYPOS` corrected, e.g. "Ebngineering"→"Engineering"); when several lanes match, the identically spelled one wins. BPMN files are never edited to fix typos. Similar labels are review prompts only, never highlighted. Covered by `src/test/lane-matching.test.ts`.
- Plain mouse-wheel scrolling is left to the page (bpmn-js zoomScroll disabled); Ctrl/⌘+wheel zooms, touch pan/pinch only in full-screen view, so the page never gets trapped.
- Filters and the selected issue live in URL search params (`q`, `match`, `issue`) on `/`, validated by passing the zod 4 schema straight to validateSearch (zod-adapter infers `{}` with zod 4).
- No database or sign-in: the demo is static by design.
- Page order on `/` is fixed: context/purpose hero, then `#changes` (model-derived counts + key changes), then `#compare` (department picker + both viewers), then `#issues` (workbook notes), then `#technical` (folded accordion); recruiters must get the point before scrolling, reviewers find detail last.
- Amber (`--lane-highlight`) is reserved for the highlighted lane; match/review statuses use quiet icon + text, not filled badges.
- Store issue-level provenance caveats with the issue data and render them in both the notes and selection summary so source conflicts remain visible in either reading path.
- Model comparison (counts, key changes, per-issue lane change) lives in `src/lib/model-comparison.ts` and uses only data parsed from the two BPMN files; lanes pair across models only when `findExactLaneMatches` finds one lane in each, tasks compare by exact name, otherwise "not mapped". Covered by `src/test/model-comparison.test.ts`. Why: no invented or inferred outcomes.
- Top of page carries one context line and one limitations note; no repeated hedges elsewhere. Why: recruiters read for ~1 minute.
- Visual style is a process-modelling tool: blueprint grid page background, cool blue-grey borders, Public Sans, 2–4px radii, no soft shadows (overrides at the end of `src/styles.css`).
