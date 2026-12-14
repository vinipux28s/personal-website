import { recordExploration } from '../../../lib/exploration';
import { useBlogCopy } from '../../../i18n/blog-copy';
import { Check, Link as LinkIcon, Linkedin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useLiquidGlassRef } from '../../../hooks/useLiquidGlass';

export function BlogShare() {
  const { t } = useBlogCopy();
  const [copied, setCopied] = useState(false);
  const articleUrl = `${window.location.origin}${window.location.pathname}`;
  const pillGlass = { material: 'clear' as const, refraction: 12, dispersion: 0.1, blur: 0.8, interactive: true, elastic: true };
  const linkedinGlassRef = useLiquidGlassRef<HTMLAnchorElement>(pillGlass);
  const copyGlassRef = useLiquidGlassRef<HTMLButtonElement>(pillGlass);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(articleUrl);
      setCopied(true);
      recordExploration('article.copy');
    } catch {
      toast.error(t("Could not copy the link. Copy the address from your browser."));
    }
  };

  return (
    <div className="blog-share">
      <a
        ref={linkedinGlassRef}
        className="liquid-glass-pill"
        onClick={() => recordExploration('article.share')}
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(articleUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("Share article on LinkedIn")}
      ><Linkedin size={17} aria-hidden="true" /></a>
      <button ref={copyGlassRef} type="button" className="liquid-glass-pill" onClick={copyLink} aria-label={copied ? t("Link copied") : t("Copy article link")}>
        {copied ? <Check size={17} aria-hidden="true" /> : <LinkIcon size={17} aria-hidden="true" />}
      </button>
      <span className="sr-only" role="status">{copied ? t("Article link copied") : ''}</span>
    </div>
  );
}
