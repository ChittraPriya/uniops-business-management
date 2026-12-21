import { useState } from 'react';

const SIZE_MAP = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
};

function getInitials(name) {
  if (!name) return 'U';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export default function Avatar({ src, name, size = 'sm', className = '' }) {
  const [failed, setFailed] = useState(false);
  const sizeClass = SIZE_MAP[size] || SIZE_MAP.sm;

  if (!src || failed) {
    return (
      <span
        aria-label={name}
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#123E3A] font-semibold text-white select-none ${sizeClass} ${className}`}
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-full object-cover object-top ring-1 ring-black/5 ${sizeClass} ${className}`}
    />
  );
}
