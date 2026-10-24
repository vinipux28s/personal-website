import { useState } from 'react';
import { useSiteLocale } from '../../../i18n/locale-context';
import { explorationCopy } from '../../../lib/exploration-copy';
import { recordExploration } from '../../../lib/exploration';
import { portfolioHref } from '../../../lib/portfolio-routing';

const failure = { en: 'Could not copy. Copy the address from your browser.', bg: 'Копирането не успя. Копирай адреса от браузъра.', de: 'Kopieren fehlgeschlagen. Kopiere die Adresse aus dem Browser.', uk: 'Не вдалося скопіювати. Скопіюй адресу з браузера.', ru: 'Не удалось скопировать. Скопируй адрес из браузера.' };
export function IssueShareButton({ id }: { id: number }) {
  const { locale } = useSiteLocale();
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const copy = explorationCopy(locale);
  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${location.origin}${portfolioHref(locale)}?issue=${id}#contact`);
      setFailed(false); setCopied(true); recordExploration('issues.share');
    } catch { setFailed(true); }
  };
  return <span>
    <button type="button" className="explore-trigger" onClick={share}>{copied ? '✓ ' : ''}{copy.label('issues.share')}</button>
    <span role="status" className={failed ? 'block text-xs' : 'sr-only'}>{failed ? failure[locale] : copied ? copy.ui[15] : ''}</span>
  </span>;
}
