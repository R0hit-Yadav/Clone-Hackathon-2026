import { useMemo } from 'react';
import { PRIORITIES, STATUSES } from '../domain/constants';
import type { Priority, StatusId } from '../domain/types';
import { store, useData } from '../store/workspaceStore';
import type { PickerField } from '../ui';
import { Avatar } from './Avatar';
import { Icon, PriorityIcon, StatusIcon } from './icons';
import { Picker, type PickerItem } from './Picker';

const TITLES: Record<PickerField, string> = {
  status: 'Change status', priority: 'Set priority', assignee: 'Assign to', labels: 'Toggle labels', project: 'Move to project',
};

export function FieldPicker({ field, ids, anchor, onClose }: { field: PickerField; ids: string[]; anchor?: { x: number; y: number }; onClose: () => void }) {
  const data = useData();
  const targets = ids.map((id) => data.issues[id]).filter(Boolean);
  const one = targets.length === 1 ? targets[0] : null;
  const noun = targets.length > 1 ? `${targets.length} issues` : one ? `${data.teamKey}-${one.number}` : '';

  const items: PickerItem[] = useMemo(() => {
    switch (field) {
      case 'status': return STATUSES.map((s) => ({ id: s.id, label: s.name, icon: <StatusIcon status={s.id} />, shortcut: s.shortcut, checked: one?.status === s.id }));
      case 'priority': return PRIORITIES.map((p) => ({ id: String(p.id), label: p.name, icon: <PriorityIcon priority={p.id} />, shortcut: p.shortcut, checked: one?.priority === p.id }));
      case 'assignee': return [
        { id: 'none', label: 'No assignee', icon: <Avatar member={null} />, shortcut: '0', checked: one ? one.assigneeId === null : false },
        ...data.members.map((m, i) => ({ id: m.id, label: m.name, icon: <Avatar member={m} />, shortcut: String(i + 1), checked: one?.assigneeId === m.id })),
      ];
      case 'labels': return data.labels.map((l) => ({ id: l.id, label: l.name, icon: <span className="dot" style={{ background: l.color }} />, checked: targets.length > 0 && targets.every((t) => t.labelIds.includes(l.id)) }));
      case 'project': return [
        { id: 'none', label: 'No project', icon: <Icon.Folder />, checked: one ? one.projectId === null : false },
        ...data.projects.map((p) => ({ id: p.id, label: p.name, icon: <span className="dot dot--square" style={{ background: p.color }} />, checked: one?.projectId === p.id })),
      ];
    }
  }, [field, data, one, targets]);

  if (!targets.length) { queueMicrotask(onClose); return null; }

  const onSelect = (id: string) => {
    const now = Date.now();
    const ids2 = targets.map((t) => t.id);
    switch (field) {
      case 'status': store.dispatch({ type: 'issue/update', ids: ids2, patch: { status: id as StatusId }, now }, `Status → ${STATUSES.find((s) => s.id === id)?.name} on ${noun}`); break;
      case 'priority': store.dispatch({ type: 'issue/update', ids: ids2, patch: { priority: Number(id) as Priority }, now }, `Priority on ${noun}`); break;
      case 'assignee': store.dispatch({ type: 'issue/update', ids: ids2, patch: { assigneeId: id === 'none' ? null : id }, now }, `Assignee on ${noun}`); break;
      case 'labels': store.dispatch({ type: 'issue/toggleLabel', ids: ids2, labelId: id, now }, `Labels on ${noun}`); break;
      case 'project': store.dispatch({ type: 'issue/update', ids: ids2, patch: { projectId: id === 'none' ? null : id }, now }, `Project on ${noun}`); break;
    }
  };

  return (
    <Picker
      title={TITLES[field]}
      placeholder={`${TITLES[field]}${noun ? ` · ${noun}` : ''}…`}
      items={items}
      multi={field === 'labels'}
      anchor={anchor}
      onSelect={onSelect}
      onClose={onClose}
      footer={field === 'labels' ? <span>Space-free multi-select · <kbd className="kbd">↵</kbd> toggles · <kbd className="kbd">Esc</kbd> done</span> : undefined}
    />
  );
}
