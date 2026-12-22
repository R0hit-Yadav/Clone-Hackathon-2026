import { useMemo } from 'react';
import { STATUSES } from '../domain/constants';
import { matchScore } from '../store/selectors';
import { store, useData } from '../store/workspaceStore';
import { Picker, type PickerItem } from './Picker';
import { Icon, StatusIcon } from './icons';

export interface Command { id: string; label: string; group: string; shortcut?: string; icon?: React.ReactNode; run: () => void; keywords?: string }

/** ⌘K — every action in the app, plus jump-to-issue by key or title. */
export function CommandPalette({ commands, onOpenIssue, onClose }: { commands: Command[]; onOpenIssue: (id: string) => void; onClose: () => void }) {
  const data = useData();
  const issueItems: PickerItem[] = useMemo(
    () => Object.values(data.issues)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((i) => ({
        id: `issue:${i.id}`,
        label: i.title,
        hint: `${data.teamKey}-${i.number}`,
        group: 'Issues',
        icon: <StatusIcon status={i.status} />,
        keywords: `${data.teamKey}-${i.number} ${STATUSES.find((s) => s.id === i.status)?.name}`,
      })),
    [data],
  );
  const items: PickerItem[] = useMemo(
    () => [...commands.map((c) => ({ id: `cmd:${c.id}`, label: c.label, group: c.group, shortcut: c.shortcut, icon: c.icon, keywords: c.keywords })), ...issueItems],
    [commands, issueItems],
  );
  void matchScore; // ranking for the issue list itself lives in selectors; palette uses substring match.

  return (
    <Picker
      title="Command palette"
      placeholder="Type a command or search issues…"
      items={items}
      wide
      emptyText="No matching commands or issues"
      onSelect={(id) => {
        if (id.startsWith('cmd:')) commands.find((c) => `cmd:${c.id}` === id)?.run();
        else onOpenIssue(id.slice(6));
      }}
      onClose={onClose}
      footer={<span><kbd className="kbd">↑</kbd><kbd className="kbd">↓</kbd> navigate · <kbd className="kbd">↵</kbd> run · <kbd className="kbd">Esc</kbd> close · {store.canUndo() ? <><Icon.Undo width={12} /> undo available</> : 'nothing to undo'}</span>}
    />
  );
}
