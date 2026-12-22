# Tracklane · Clone Hackathon 2026, Round 1

> **Clone Hackathon 2026 build · educational replica.** Tracklane is a clean-room replica of a Jira software project: the board, list, issue view and summary. It was built by **Rohit Yadav (solo)** for the [haX.baby Clone Hackathon](https://hax.baby/clone). It is not affiliated with or endorsed by Atlassian.

| | |
|---|---|
| **Live app** | https://r0hit-yadav.github.io/Clone-Hackathon-2026/app/ |
| **Round 1 dossier (web)** | https://r0hit-yadav.github.io/Clone-Hackathon-2026/ |
| **Round 1 dossier (PDF)** | [`public/Round1-Dossier-Rohit-Yadav.pdf`](public/Round1-Dossier-Rohit-Yadav.pdf) |
| **Builder** | [github.com/R0hit-Yadav](https://github.com/R0hit-Yadav) |

![Tracklane board](public/screens/board.png)

The sample project, **ChainSetu Platform**, follows how an Indian IT services team runs a client's blockchain and payments work: node setup, UPI bugs, production support, KT sessions and learning tasks.

## What's in it

- **Board.** Four status columns with issue and point counts. Drag cards with mouse or touch: the card tilts, a gap opens where it will land, and the other cards slide out of the way. Each column has an inline "Create" at the bottom. <kbd>Shift</kbd>+<kbd>←</kbd>/<kbd>→</kbd> moves a card from the keyboard.
- **List.** A sortable table. Status, assignee, priority and points edit right in the row. Checkboxes and select-all open a bulk bar to transition, assign, prioritise, label or delete.
- **Issue view.** A dialog with its own URL (`#/board?issue=SETU-101`). The summary and description edit in place. It has a details panel, comments, and a history of every field change. Prev/next arrows step through the current view.
- **Summary.** Seven-day counts, a status donut, recent activity, a priority chart, types of work and team workload.
- **Create issue** (<kbd>C</kbd>). Issue type, status, assignee, priority, labels, epic, points and due date. Validation is shown inline, the draft is kept if the dialog closes, and "Create another" keeps the form open.
- **Find things.** Board search, an avatar row to filter by person, "Only my issues", filters by type, priority, label and epic, epics in the sidebar, and a command menu (<kbd>Ctrl</kbd>+<kbd>K</kbd>).
- **Undo and redo** for every change (<kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd>). Deleting shows a flag with Undo.
- **Saving.** Data is kept in localStorage with schema versioning and step-by-step migration (v1 → v4). An old saved demo project is backed up and replaced with the current one. Unreadable data is backed up and the demo is restored. If storage is full or blocked, the app keeps working in memory. Changes sync between open tabs.
- **States.** Skeletons while loading, empty and no-results states, inline validation, and an error boundary.
- **Intro.** On load the Tracklane mark draws itself, then mark and name fly into the header while the page rises in. Click or press a key to skip; off for reduced motion.
- **Look and feel.** Light and dark themes, layouts from 1440px down to 390px, and `prefers-reduced-motion` support. Every menu is an ARIA combobox, and dialogs trap focus and return it on close.

Press <kbd>?</kbd> in the app to see all shortcuts.

## Architecture

```
src/
  domain/      types · constants · seed (ChainSetu Platform project) · ids
  store/       reducer.ts         pure actions; also writes the activity log
               history.ts         undo/redo, merges quick edits, keeps 100 steps
               selectors.ts       filter · search · sort · group · summary stats
               persistence.ts     versioned save/load, migrations, recovery
               workspaceStore.ts  external store, flags, sync between tabs
  brand.ts     the logo as SVG strokes · intro.ts  the load animation (also used by the dossier)
  hooks/       useHotkeys (key sequences, input guard) · useRoute (hash router)
               useDialog (focus trap, exit animation) · useFlip (card reordering animation)
  components/  Shell (top nav, sidebar, header, filter bar) · BoardView · ListView
               SummaryView · IssueView · overlays (create, command menu, help, flags)
               Picker (shared combobox) · FieldPicker · primitives · icons · states
  styles/      tokens.css (design tokens, both themes) · app.css (components, breakpoints)
index.html     Round 1 dossier (also printed to PDF)
app/index.html app entry
```

Data flows one way: **UI → `store.dispatch(action)` → reducer → history → save → subscribers.** The store layer has no React imports, so it is tested directly.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173/Clone-Hackathon-2026/app/
npm test             # 29 unit tests (reducer, history, selectors, persistence)
npm run build && npm run preview &   # then:
npm run e2e          # 29 browser checks + screenshots; fails on any console error
npm run pdf          # rebuild the dossier PDF
npm run deploy       # publish dist/ to GitHub Pages
```

## Clean-room statement

- Nothing was scraped, mirrored or copied from Atlassian: no DOM dumps, CSS, JS bundles, fonts, icons or hot-linked assets.
- The name, logo and icons are my own, drawn as inline SVG. All styles are written from scratch, and the tickets in the sample project are invented.
- The app shows a "Clone Hackathon build" label in the top bar and the sidebar.

## AI disclosure

```yaml
aiDisclosure:
  tools: [Claude Code (Anthropic)]
  usedFor: boilerplate, first drafts of unit tests and the Puppeteer script, CSS iterations, editing the dossier text
  humanOwned: architecture (store / history / selectors / persistence), screen list, edge cases,
              shortcut map, visual direction, review and testing of everything shipped
```

## License

MIT © Rohit Yadav
