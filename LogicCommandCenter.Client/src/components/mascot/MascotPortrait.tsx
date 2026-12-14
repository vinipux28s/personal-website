import celebrateUrl from './art/vini-celebrate.webp';
import './mascot-art.css';

export function MascotPortrait() {
  return (
    <span className="bear-portrait" aria-hidden="true">
      <img src={celebrateUrl} alt="" width={72} height={72} decoding="async" loading="lazy" draggable={false} />
    </span>
  );
}
