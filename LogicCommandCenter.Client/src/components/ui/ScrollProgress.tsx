import { useEffect, useRef } from 'react';
import { observeScrollProgress } from '../../lib/scroll-progress';

export function ScrollProgress() {
  const fill = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!fill.current) return;
    return observeScrollProgress(fill.current);
  }, []);

  return <div className="site-scroll-progress" aria-hidden="true">
    <span ref={fill} className="site-scroll-progress-fill" />
  </div>;
}
