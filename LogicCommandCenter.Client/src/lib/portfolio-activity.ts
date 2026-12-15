import { recordExploration } from './exploration';
import { formatActivityExcerpt } from './activity-format';
import { apiConfig } from '../api/config';
import type { BlogPostListItem } from '../types/blog';

// Keep the loading shell and natural height; this read-only island needs no
// React runtime, router or authentication bootstrap to insert two links.
export async function activateActivity(host: HTMLElement) {
  const section = host.querySelector<HTMLElement>('section')!;
  const status = section.querySelector<HTMLElement>('[role=status]')!;
  try {
    const response = await fetch(`${apiConfig.baseUrl}/api/blog/posts`);
    if (!response.ok) throw new Error('Published articles unavailable');
    const items: BlogPostListItem[] = await response.json();
    const posts = items.filter(post => post.status === 'Published')
      .sort((a, b) => (Date.parse(b.publishedAt ?? '') || 0) - (Date.parse(a.publishedAt ?? '') || 0)).slice(0, 3);
    if (!posts.length) status.textContent = section.dataset.emptyLabel!;
    else {
      const list = document.createElement('ul');
      list.className = 'about-activity-list';
      const arrow = section.querySelector<HTMLTemplateElement>('[data-activity-arrow]')!;
      for (const post of posts) {
        const row = document.createElement('li');
        row.className = 'about-activity-item';
        const link = document.createElement('a');
        link.addEventListener('click', () => recordExploration('blog.latest'));
        link.href = `/blog/${encodeURIComponent(post.slug)}`;
        link.className = 'group block rounded-lg px-2 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#83c3ff] pf-theme-4-3';
        const topRow = document.createElement('span');
        topRow.className = 'flex items-center justify-between gap-2.5';
        const title = document.createElement('span');
        title.className = 'min-w-0 flex-1 truncate text-[12.5px] font-medium leading-[1.3] pf-theme-4-4';
        title.textContent = post.title;
        const meta = document.createElement('span');
        meta.className = 'flex shrink-0 items-center gap-1.5';
        if (post.publishedAt) {
          const time = document.createElement('time');
          time.dateTime = post.publishedAt;
          time.className = 'whitespace-nowrap text-[11px] tabular-nums pf-theme-4-5';
          time.textContent = new Date(post.publishedAt).toLocaleDateString(section.dataset.intlLocale, { month: 'short', day: 'numeric' });
          meta.append(time);
        }
        meta.append(arrow.content.cloneNode(true));
        topRow.append(title, meta);
        link.append(topRow);
        const excerptText = formatActivityExcerpt(post.excerpt);
        if (excerptText) {
          const excerpt = document.createElement('span');
          excerpt.className = 'mt-0.5 block truncate text-[11.5px] leading-[1.35] pf-theme-4-2';
          excerpt.textContent = excerptText;
          link.append(excerpt);
        }
        row.append(link); list.append(row);
      }
      status.replaceWith(list);
    }
  } catch { section.dataset.activityState = 'error'; status.textContent = section.dataset.errorLabel!; }
  finally { section.setAttribute('aria-busy', 'false'); host.dataset.islandReady = 'true'; }
}
