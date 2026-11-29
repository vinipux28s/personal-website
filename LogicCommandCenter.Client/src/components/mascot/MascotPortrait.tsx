import guideUrl from './art/vini-guide.webp';
import glanceUrl from './art/vini-guide-glance.webp';
import celebrateUrl from './art/vini-celebrate.webp';
import './mascot-art.css';

export function MascotPortrait({ pose }: { pose: 'guide' | 'celebrate' }) {
  return (
    <span className={`bear-portrait bear-portrait--${pose}`} aria-hidden="true" data-mascot-guide={pose === 'guide' ? '' : undefined}>
      <picture>
        {pose === 'guide' && <source media="(prefers-reduced-motion: no-preference)" srcSet={glanceUrl} />}
        <img src={pose === 'guide' ? guideUrl : celebrateUrl} alt="" width={72} height={72} decoding="async"
          loading={pose === 'celebrate' ? 'lazy' : undefined} draggable={false} />
      </picture>
    </span>
  );
}
