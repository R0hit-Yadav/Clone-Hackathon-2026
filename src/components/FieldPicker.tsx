import { useMemo } from 'react';
import { ISSUE_TYPES, POINT_SCALE, PRIORITIES, STATUSES } from '../domain/constants';
import type { IssueType, Priority, StatusId } from '../domain/types';
import { store, useData } from '../store/workspaceStore';
import type { PickerField } from '../ui';
import { Icon, PriorityIcon, TypeIcon } from './icons';
import { Picker, type PickerItem } from './Picker';
import { Avatar, Lozenge } from './primitives';

const TITLES: Record<PickerField, string> = {
  status: 'Transition', priority: 'Priority', assignee: 'Assignee', labels: 'Labels', epic: 'Epic', type: 'Issue type', points: 'Story points',
};

export function FieldPicker({ field, ids, anchor, onClose }: { field: PickerField; ids: string[]; anchor?: { x: number; y: number }; onClose: () => void }) {
  const data = useData();
  const targets = ids.map((id) => data.issues[id]).filter(Boolean);
  const one = targets.length === 1 ? targets[0] : null;
  const noun = targets.length > 1 ? `${targets.length} issues` : one ? `${data.projectKey}-${one.number}` : '';

  const items: PickerItem[] = useMemo(() => {
    switch (field) {
      case 'status': return STATUSES.map((s) => ({ id: s.id, label: s.name, render: <Lozenge status={s.id} />, shortcut: s.shortcut, checked: one?.status === s.id }));
      case 'priority': return PRIORITIES.map((p) => ({ id: String(p.id), label: p.name, icon: <PriorityIcon priority={p.id} />, shortcut: p.shortcut, checked: one?.priority === p.id }));
      case 'type': return ISSUE_TYPES.map((t, i) => ({ id: t.id, label: t.name, icon: <TypeIcon type={t.id} />, shortcut: String(i + 1), checked: one?.type === t.id }));
      case 'points': return [{ id: 'none', label: 'None', shortcut: '0', checked: one ? one.points === null : false }, ...POINT_SCALE.map((n) => ({ id: String(n), label: `${n} ${n === 1 ? 'point' : 'points'}`, checked: one?.points === n }))];
      case 'assignee': {
        const me = data.members.find((m) => m.id === data.currentUserId);
        return [
          ...(me ? [{ id: me.id, label: `${me.name} (you)`, icon: <Avatar member={me} size={20} />, hint: me.role, checked: one?.assigneeId === me.id, group: 'Suggestions' }] : []),
          { id: 'none', label: 'Unassigned', icon: <Avatar member={null} size={20} />, checked: one ? one.assigneeId === null : false, group: 'Suggestions' },
          ...data.members.filter((m) => m.id !== data.currentUserId).map((m) => ({ id: m.id, label: m.name, hint: m.role, icon: <Avatar member={m} size={20} />, checked: one?.assigneeId === m.id, group: 'Team' })),
        ];
      }
      case 'labels': return data.labels.map((l) => ({ id: l.id, label: l.name, icon: <span className="tag__dot" style={{ background: l.color }} />, checked: targets.length > 0 && targets.every((t) => t.labelIds.includes(l.id)) }));
      case 'epic': return [
        { id: 'none', label: 'No epic', icon: <Icon.Bolt />, checked: one ? one.epicId === null : false },
        ...data.epics.map((e) => ({ id: e.id, label: e.name, icon: <span className="epic-swatch" style={{ background: e.color }} />, checked: one?.epicId === e.id })),
      ];
    }
  }, [field, data, one, targets]);

  if (!targets.length) { queueMicrotask(onClose); return null; }

  const onSelect = (id: string) => {
    const now = Date.now();
    const ids2 = targets.map((t) => t.id);
    const upd = (patch: Parameters<typeof store.dispatch>[0] & { type: 'issue/update' } extends { patch: infer P } ? P : never, label: string) =>
      store.dispatch({ type: 'issue/update', ids: ids2, patch, now }, `${label} · ${noun}`);
    switch (field) {
      case 'status': upd({ status: id as StatusId }, `Status → ${STATUSES.find((s) => s.id === id)?.name}`); break;
      case 'priority': upd({ priority: Number(id) as Priority }, 'Priority'); break;
      case 'type': upd({ type: id as IssueType }, 'Issue type'); break;
      case 'points': upd({ points: id === 'none' ? null : Number(id) }, 'Story points'); break;
      case 'assignee': upd({ assigneeId: id === 'none' ? null : id }, 'Assignee'); break;
      case 'epic': upd({ epicId: id === 'none' ? null : id }, 'Epic'); break;
      case 'labels': store.dispatch({ type: 'issue/toggleLabel', ids: ids2, labelId: id, now }, `Labels · ${noun}`); break;
    }
  };

  return (
    <Picker title={TITLES[field]} placeholder={field === 'assignee' ? 'Search people…' : `${TITLES[field]}${noun ? ` for ${noun}` : ''}`}
      items={items} multi={field === 'labels'} anchor={anchor} onSelect={onSelect} onClose={onClose}
      footer={field === 'labels' ? <span>Pick several · <kbd className="kbd">Esc</kbd> when done</span> : undefined} />
  );
}
