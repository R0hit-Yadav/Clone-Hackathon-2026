# Tracklane: Clone Hackathon 2026 · Round 1

> **Clone Hackathon 2026 build · educational replica.** Tracklane is a clean-room replica of a keyboard-first issue tracker (reference product studied: **Linear**). It was built by **Rohit Yadav (solo)** as Round 1 proof of work for [haX.baby Clone Hackathon](https://hax.baby/clone). It is not affiliated with Linear.

| | |
|---|---|
| **Live replica** | https://r0hit-yadav.github.io/Clone-Hackathon-2026/app/ |
| **Round 1 dossier (web)** | https://r0hit-yadav.github.io/Clone-Hackathon-2026/ |
| **Round 1 dossier (PDF)** | [`public/Round1-Dossier-Rohit-Yadav.pdf`](public/Round1-Dossier-Rohit-Yadav.pdf) |
| **Builder** | [github.com/R0hit-Yadav](https://github.com/R0hit-Yadav) |

![Tracklane list view](public/screens/list.png)

## What works

- **List view:** issues grouped by status, with sticky headers, dense 40px rows, and inline priority, status and assignee pickers.
- **Board view:** drag & drop with an insertion line and fractional ordering, or <kbd>Shift</kbd>+<kbd>←</kbd>/<kbd>→</kbd> from the keyboard.
- **Command palette** (<kbd>⌘/Ctrl</kbd>+<kbd>K</kbd>): every action, plus jump to any issue by key or title.
- **Pickers:** <kbd>S</kbd> status, <kbd>P</kbd> priority, <kbd>A</kbd> assignee, <kbd>L</kbd> labels and <kbd>Shift</kbd>+<kbd>P</kbd> project. Each one supports type-to-filter and digit shortcuts, and works on the focused issue or the whole selection.
- **Selection & bulk edit:** <kbd>X</kbd> to select, <kbd>⌘A</kbd> to select all visible, then a floating bulk bar.
- **Composer** (<kbd>C</kbd>): inline validation, a draft that survives reloads, <kbd>⌘</kbd>+<kbd>↵</kbd> to save, and a "create more" option.
- **Detail drawer:** live edits, prev/next, and deep links (`#/list?issue=TRK-17`). On mobile it becomes a full-screen sheet.
- **Undo / redo** for every mutation (<kbd>⌘Z</kbd> / <kbd>⌘⇧Z</kbd>). Rapid edits are coalesced, and deletes come with an Undo toast.
- **Search & filters:** ranked search (exact key › prefix › word › substring), plus filters by status, priority, assignee and label, five sort modes, and a project scope in the URL.
- **Persistence:** a versioned localStorage envelope with schema migration (v1→v2), corrupt-data recovery with a backup, quota and private-mode fallback, and cross-tab sync.
- **States:** hydration skeletons with zero layout shift, empty, filtered-empty and empty-column states, an offline toast, and an error boundary.
- **Design:** a token-driven design system, dark and light themes (following `prefers-color-scheme` on first load), responsive from 1440 down to 390px, and `prefers-reduced-motion` support.
- **Accessibility:** ARIA combobox and listbox menus, focus restoration, visible focus rings, a skip link, and live regions for toasts.

Press <kbd>?</kbd> in the app for the full shortcut sheet.

## Architecture

```
src/
  domain/      types.ts · constants.ts · seed.ts · ids.ts        ← pure model
  store/       reducer.ts    pure actions, structural sharing
               history.ts    undo/redo, coalescing, cap 100
               selectors.ts  filter · ranked search · sort · group
               persistence.ts versioned load/save, migrate, recover
               workspaceStore.ts  external store + toasts + sync (useSyncExternalStore)
  hooks/       useHotkeys.ts (sequences, modifiers, input guard) · useRoute.ts (hash router)
  components/  Picker (shared combobox) · CommandPalette · FieldPicker · IssueList/Row
               Board · IssueDetail · CreateIssueModal · Toolbar · Sidebar · Toasts · states
  styles/      tokens.css (design tokens, themes) · app.css (components, breakpoints)
index.html     Round 1 dossier (also printed to PDF)
app/index.html Tracklane app entry
```

The data flow runs one way: **UI → `store.dispatch(action, label, coalesceKey)` → reducer → history → debounced save → subscribers**. The store layer has no React imports, so it is unit-tested directly.

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173/Clone-Hackathon-2026/app/
npm test             # 22 unit tests (reducer, history, selectors, persistence)
npm run build && npm run preview &   # then:
npm run e2e          # 18 browser checks + screenshots, fails on any console error
npm run pdf          # regenerate the dossier PDF
npm run deploy       # publish dist/ to GitHub Pages (gh-pages branch)
```

## Clean-room statement

- No scraping, mirroring, DOM dumps, copied CSS/JS bundles, or hot-linked assets from the reference product.
- All icons are hand-drawn inline SVGs. All styles are original CSS. Seed data is fictional.
- The app carries a visible "Clone Hackathon 2026 build · educational replica" label on every screen.

## AI disclosure

```yaml
aiDisclosure:
  tools: [Claude Code (Anthropic)]
  usedFor: scaffolding & boilerplate, unit-test and E2E-script drafting, CSS iteration, dossier copy editing
  humanOwned: architecture (store / history / selectors / persistence layering), edge-case list,
              keyboard map, design tokens, review of every line shipped
```

## License

MIT © Rohit Yadav
