import React from 'react';
import type { Member } from '@/lib/types';

const COLORS = ['#5b1e2a', '#23473a', '#5c431f', '#263b56', '#4a2c48', '#3f4a1e', '#6a2e1a'];

function hashColor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973;
  return COLORS[h % COLORS.length];
}

export function initialsOf(name: string): string {
  const clean = name.replace(/^@/, '').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase() || '?';
}

type Props = {
  member: Pick<Member, 'id' | 'name' | 'avatar'>;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'hero';
  className?: string;
};

const MemberAvatar: React.FC<Props> = ({ member, size = 'md', className = '' }) => {
  const style = { '--av-bg': hashColor(member.id) } as React.CSSProperties;
  return (
    <span className={`avatar avatar--${size} ${className}`.trim()} style={style} aria-hidden="true">
      {member.avatar ? (
        <img src={member.avatar} alt="" loading="lazy" decoding="async" />
      ) : (
        <span className="avatar__initials">{initialsOf(member.name)}</span>
      )}
    </span>
  );
};

export default MemberAvatar;
