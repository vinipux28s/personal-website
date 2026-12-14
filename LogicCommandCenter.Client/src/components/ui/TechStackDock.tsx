import type { CSSProperties, ReactNode } from 'react';
import './tech-stack-dock.css';

export interface TechStackDockItem {
  name: string;
  icon: ReactNode;
  tileBg: string;
  tileFg: string;
  tileBorder?: string;
  tilt: number;
  offsetY?: number;
}

interface TechStackDockProps {
  items: TechStackDockItem[];
  rowSize?: number;
  ariaLabel?: string;
}

export function TechStackDock({ items, rowSize = 5, ariaLabel = 'Technology stack' }: TechStackDockProps) {
  const rows: TechStackDockItem[][] = [];
  for (let i = 0; i < items.length; i += rowSize) {
    rows.push(items.slice(i, i + rowSize));
  }

  return (
    <div className="tech-dock" role="region" aria-label={ariaLabel}>
      {rows.map((row, rowIndex) => (
        <ul key={rowIndex} className="tech-dock-row">
          {row.map((tech) => (
            <li
              key={tech.name}
              className="tech-dock-item"
              style={
                {
                  '--tilt': `${tech.tilt}deg`,
                  '--offset-y': `${tech.offsetY ?? 0}px`,
                } as CSSProperties
              }
            >
              <button
                type="button"
                className="tech-dock-tile"
                aria-label={tech.name}
                style={
                  {
                    '--tile-bg': tech.tileBg,
                    '--tile-fg': tech.tileFg,
                    '--tile-border': tech.tileBorder ?? 'rgb(255 255 255 / 0.18)',
                  } as CSSProperties
                }
              >
                <span className="tech-dock-icon" aria-hidden="true">
                  {tech.icon}
                </span>
              </button>
              <span className="tech-dock-tooltip" aria-hidden="true">
                {tech.name}
              </span>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
