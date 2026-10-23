import { recordExploration } from '../../../lib/exploration';
import { useBlogCopy } from '../../../i18n/blog-copy';
import { useEffect, useState, type RefObject } from 'react';
import { List } from 'lucide-react';

interface Heading {
  id: string;
  label: string;
  level: number;
}

export function BlogTableOfContents({
  articleRef,
  content,
}: {
  articleRef: RefObject<HTMLDivElement | null>;
  content: string;
}) {
  const { t } = useBlogCopy();
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    const root = articleRef.current;
    if (!root) return;

    // Read rendered Markdown: this also handles setext headings and inline formatting.
    const elements = Array.from(root.querySelectorAll<HTMLHeadingElement>('h2, h3'));
    const usedIds = new Set<string>();
    const entries = elements.map((element) => {
      const label = element.textContent?.trim() || 'Section';
      const base = `section-${label.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'heading'}`;
      let id = base;
      let suffix = 2;
      while (usedIds.has(id)) id = `${base}-${suffix++}`;
      usedIds.add(id);
      element.id = id;
      return { id, label, level: Number(element.tagName.slice(1)) };
    });
    setHeadings(entries);

    let frame = 0;
    let userScroll = false;
    const scrollIntent = (event: Event) => {
      if (event instanceof KeyboardEvent && (!['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key) || (event.target instanceof Element && event.target.closest('input,textarea,[contenteditable="true"]')))) return;
      userScroll = true;
    };
    const updateActive = () => {
      const current = elements.filter((element) => element.getBoundingClientRect().top <= 150).at(-1);
      setActiveId(current?.id ?? elements[0]?.id ?? '');
    };
    const onScroll = () => {
      if (userScroll && !document.hidden && window.scrollY > 200) recordExploration('article.progress', true);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(updateActive);
    };
    updateActive();
    // Restore direct section links after the asynchronous article request finishes.
    let hash = window.location.hash.slice(1);
    try { hash = decodeURIComponent(hash); } catch { /* A malformed fragment has no matching heading. */ }
    elements.find((element) => element.id === hash)?.scrollIntoView();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', scrollIntent, { passive: true });
    window.addEventListener('touchmove', scrollIntent, { passive: true });
    window.addEventListener('keydown', scrollIntent);
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', scrollIntent);
      window.removeEventListener('touchmove', scrollIntent);
      window.removeEventListener('keydown', scrollIntent);
      window.removeEventListener('resize', onScroll);
    };
  }, [articleRef, content]);

  if (!headings.length) return null;

  return (
    <aside className="blog-toc">
      <details open className="blog-toc-inner">
        <summary className="blog-eyebrow"><List size={15} aria-hidden="true" /> {t("In this article")}</summary>
        <nav aria-label={t("Table of contents")}>
          <ol>
            {headings.map((heading) => (
              <li key={heading.id} className={heading.level === 3 ? 'blog-toc-subsection' : ''}>
                <a
                  href={`#${heading.id}`}
                  aria-current={activeId === heading.id ? 'location' : undefined}
                  onClick={() => { setActiveId(heading.id); recordExploration('article.toc'); }}
                >
                  {heading.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </details>
    </aside>
  );
}
