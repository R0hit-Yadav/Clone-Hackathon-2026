import type { Member } from '../domain/types';
import { Icon } from './icons';

export function Avatar({ member, size = 18 }: { member: Member | null | undefined; size?: number }) {
  if (!member) {
    return <span className="avatar avatar--empty" style={{ width: size, height: size }} aria-label="Unassigned" role="img"><Icon.User width={size - 6} height={size - 6} /></span>;
  }
  return (
    <span className="avatar" role="img" aria-label={member.name} title={member.name}
      style={{ width: size, height: size, background: member.color, fontSize: Math.round(size * 0.42) }}>
      {member.initials}
    </span>
  );
}
