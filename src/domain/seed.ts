import type { Issue, Priority, StatusId, WorkspaceData } from './types';

const members = [
  { id: 'm_rohit', name: 'Rohit Yadav', initials: 'RY', color: '#5b5bd6' },
  { id: 'm_ava', name: 'Ava Chen', initials: 'AC', color: '#d6409f' },
  { id: 'm_leo', name: 'Leo Martins', initials: 'LM', color: '#12a594' },
  { id: 'm_sara', name: 'Sara Okafor', initials: 'SO', color: '#e5484d' },
];

const labels = [
  { id: 'l_bug', name: 'Bug', color: '#e5484d' },
  { id: 'l_feature', name: 'Feature', color: '#8e4ec6' },
  { id: 'l_improve', name: 'Improvement', color: '#3e63dd' },
  { id: 'l_design', name: 'Design', color: '#d6409f' },
  { id: 'l_perf', name: 'Performance', color: '#f76b15' },
  { id: 'l_a11y', name: 'Accessibility', color: '#12a594' },
];

const projects = [
  { id: 'p_web', name: 'Web App', color: '#5b5bd6' },
  { id: 'p_mobile', name: 'Mobile Polish', color: '#12a594' },
  { id: 'p_infra', name: 'Sync Engine', color: '#f76b15' },
];

type Row = [string, StatusId, Priority, string | null, string[], string | null, string?];

const rows: Row[] = [
  ['Command palette fuzzy ranking ignores issue keys', 'in_progress', 1, 'm_rohit', ['l_bug'], 'p_web', 'Typing "TRK-4" should rank the exact key first. Currently title matches win.'],
  ['Board columns collapse below 768px into swipeable lanes', 'in_review', 2, 'm_ava', ['l_design', 'l_feature'], 'p_mobile', 'Use scroll-snap with 86vw lanes so the next column peeks in.'],
  ['Undo stack should coalesce rapid title edits', 'todo', 2, 'm_rohit', ['l_improve'], 'p_infra', 'Group edits to the same field within 1s into one history entry.'],
  ['Cross-tab sync drops updates during quota errors', 'todo', 1, 'm_leo', ['l_bug'], 'p_infra'],
  ['Focus ring disappears on priority picker items', 'backlog', 3, 'm_sara', ['l_a11y', 'l_bug'], 'p_web'],
  ['Add reduced-motion fallback to drawer transitions', 'done', 3, 'm_ava', ['l_a11y'], 'p_web'],
  ['Skeleton rows should match final row height (no layout shift)', 'done', 3, 'm_rohit', ['l_perf', 'l_design'], 'p_web'],
  ['Keyboard: Shift+← / Shift+→ moves issue between columns', 'in_progress', 2, 'm_rohit', ['l_feature'], 'p_web'],
  ['Empty state for filtered views with “Clear filters” action', 'done', 4, 'm_sara', ['l_design'], 'p_web'],
  ['Persist draft of the new-issue form across reloads', 'in_review', 3, 'm_leo', ['l_improve'], 'p_web'],
  ['Label picker supports type-to-filter and multi-select', 'todo', 3, 'm_ava', ['l_feature'], 'p_web'],
  ['Virtualize list beyond 2,000 issues', 'backlog', 4, null, ['l_perf'], 'p_infra'],
  ['Schema migration v1 → v2 for persisted workspace', 'done', 2, 'm_leo', ['l_improve'], 'p_infra'],
  ['Detail sheet becomes full-screen on mobile', 'in_progress', 2, 'm_ava', ['l_design'], 'p_mobile'],
  ['Due date chip turns red when overdue', 'todo', 4, null, ['l_design'], 'p_web'],
  ['Corrupted storage recovery with backup + toast', 'done', 1, 'm_rohit', ['l_bug'], 'p_infra'],
  ['Search highlights matching text in titles', 'backlog', 4, 'm_sara', ['l_improve'], 'p_web'],
  ['Bulk select with X and apply status to selection', 'in_review', 2, 'm_rohit', ['l_feature'], 'p_web'],
  ['Touch targets ≥ 44px in mobile toolbar', 'todo', 3, 'm_sara', ['l_a11y'], 'p_mobile'],
  ['Investigate jank when dragging cards across columns', 'backlog', 0, null, ['l_perf'], 'p_web'],
  ['Shortcut help overlay (?) grouped by context', 'done', 3, 'm_ava', ['l_feature'], 'p_web'],
  ['Drop deprecated v0 export format', 'canceled', 4, 'm_leo', [], 'p_infra'],
  ['Theme toggle respects prefers-color-scheme on first load', 'done', 3, 'm_ava', ['l_design'], 'p_web'],
  ['Offline banner when navigator goes offline', 'backlog', 3, null, ['l_feature'], 'p_infra'],
];

/** Deterministic seed so screenshots and tests are reproducible. */
export function createSeed(now = Date.UTC(2026, 11, 20, 10, 0, 0)): WorkspaceData {
  const issues: Record<string, Issue> = {};
  const day = 86_400_000;
  rows.forEach(([title, status, priority, assigneeId, labelIds, projectId, description], i) => {
    const id = `iss_seed${String(i + 1).padStart(2, '0')}`;
    const due = i % 5 === 0 ? new Date(now + (i - 8) * day).toISOString().slice(0, 10) : null;
    issues[id] = {
      id,
      number: i + 1,
      title,
      description: description ?? '',
      status,
      priority,
      assigneeId,
      labelIds,
      projectId,
      dueDate: due,
      sortOrder: (i + 1) * 1000,
      createdAt: now - (rows.length - i) * day * 0.7,
      updatedAt: now - (rows.length - i) * day * 0.3,
    };
  });
  return { teamKey: 'TRK', nextNumber: rows.length + 1, issues, members, labels, projects };
}
