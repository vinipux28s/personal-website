import { Check, Link as LinkIcon, Linkedin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export function BlogShare() {
  const [copied, setCopied] = useState(false);
  const articleUrl = `${window.location.origin}${window.location.pathname}`;

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(articleUrl);
      setCopied(true);
    } catch {
      toast.error('Could not copy the link. Copy the address from your browser.');
    }
  };

  return (
    <div className="blog-share">
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(articleUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share article on LinkedIn"
      ><Linkedin size={17} aria-hidden="true" /></a>
      <button type="button" onClick={copyLink} aria-label={copied ? 'Link copied' : 'Copy article link'}>
        {copied ? <Check size={17} aria-hidden="true" /> : <LinkIcon size={17} aria-hidden="true" />}
      </button>
      <span className="sr-only" role="status">{copied ? 'Article link copied' : ''}</span>
    </div>
  );
}
