import { recordExploration } from './exploration';
import { apiConfig } from '../api/config';
import type { BlogPostListItem } from '../types/blog';

// Keep the loading shell and natural height; this read-only island needs no
// React runtime, router or authentication bootstrap to insert three links.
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
      list.className = 'space-y-1';
      const arrow = section.querySelector<HTMLTemplateElement>('[data-activity-arrow]')!;
      for (const post of posts) {
        const row = document.createElement('li');
        const link = document.createElement('a');
        link.addEventListener('click', () => recordExploration('blog.latest'));
        link.href = `/blog/${encodeURIComponent(post.slug)}`;
        link.className = 'group flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-400 pf-theme-4-3';
        const text = document.createElement('span');
        text.className = 'min-w-0 flex-1';
        const title = document.createElement('span');
        title.className = 'block line-clamp-2 text-[12px] font-medium leading-snug pf-theme-4-4';
        title.textContent = post.title;
        text.append(title);
        if (post.publishedAt) {
          const time = document.createElement('time');
          time.dateTime = post.publishedAt;
          time.className = 'mt-0.5 block text-[10px] pf-theme-4-5';
          time.textContent = new Date(post.publishedAt).toLocaleDateString(section.dataset.intlLocale, { month: 'short', day: 'numeric' });
          text.append(time);
        }
        link.append(text, arrow.content.cloneNode(true));
        row.append(link); list.append(row);
      }
      status.replaceWith(list);
    }
  } catch { section.dataset.activityState = 'error'; status.textContent = section.dataset.errorLabel!; }
  finally { section.setAttribute('aria-busy', 'false'); host.dataset.islandReady = 'true'; }
}
