import { useState, type CSSProperties } from 'react';
import { normalizeOwnerAvatar } from '../../types/guestbook';

export function ProfileAvatar({ src, alt = '', size = 28, className = '', style }: {
  src?: string | null;
  alt?: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const imageSrc = normalizeOwnerAvatar({ name: alt, avatarUrl: src || '' }).avatarUrl;
  const initials = alt.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => Array.from(part)[0]).join('').toLocaleUpperCase() || '?';

  return (
    <span
      data-profile-avatar
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-500/15 text-[var(--fgColor-default,currentColor)] ${className}`}
      style={{ ...style, width: size, height: size, aspectRatio: '1', fontSize: Math.max(10, size * .36), fontWeight: 600, lineHeight: 1 }}
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
    >
      <span aria-hidden="true">{initials}</span>
      {imageSrc && failedSrc !== imageSrc && (
        <img src={imageSrc} alt="" referrerPolicy="no-referrer" width={size} height={size}
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFailedSrc(imageSrc)} />
      )}
    </span>
  );
}
