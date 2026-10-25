import type { CreateBlogPostPayload } from '../../../types/blog';

export function normalizeSocialText(text: string): string {
  return text.replace(/\r\n?/g, '\n').trim();
}

export function withArticleUrl(text: string, articleUrl?: string | null): string {
  text = normalizeSocialText(text);
  return !articleUrl || text.toLowerCase().includes(articleUrl.toLowerCase())
    ? text
    : `${text}\n\n${articleUrl}`;
}

export function socialPreviewText(form: CreateBlogPostPayload, articleUrl?: string | null) {
  const title = form.title.trim();
  // Match the API's excerpt fallback before the draft has been saved.
  const plain = form.contentMarkdown.replace(/[#>*`\[\]()_~-]/g, ' ').replace(/\s+/g, ' ').trim();
  const excerpt = form.excerpt?.trim() || (plain.length <= 220 ? plain : `${plain.slice(0, 217)}...`);
  return {
    linkedIn: withArticleUrl(form.linkedInCopy?.trim() ? form.linkedInCopy : `${title}\n\n${excerpt}`, articleUrl),
    x: withArticleUrl(form.xCopy?.trim() ? form.xCopy : title, articleUrl),
  };
}
