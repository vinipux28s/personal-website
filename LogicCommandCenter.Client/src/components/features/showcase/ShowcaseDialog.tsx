import { useEffect, useState } from 'react';
import type { ShowcaseDetailModalProps } from './ShowcaseDetailModal';

type Details = typeof import('./ShowcaseDetailModal');
let loaded: Details | undefined;

export function warmDetails() {
  if (!loaded) void import('./ShowcaseDetailModal').then(module => { loaded = module; }).catch(() => {
    // A speculative load can fail. Retry when the visitor opens the dialog.
  });
}

// Render as soon as the chunk arrives, without waiting for a Suspense retry.
export function ShowcaseDialog(props: ShowcaseDetailModalProps) {
  const [details, setDetails] = useState(() => loaded);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (details) return;
    let active = true;
    import('./ShowcaseDetailModal').then(module => {
      loaded = module;
      if (active) setDetails(module);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [details]);

  useEffect(() => {
    if (failed) props.onClose();
  }, [failed, props.onClose]);

  return details ? <details.ShowcaseDetailModal {...props} /> : null;
}
