import type { CreateBlogPostPayload } from '../../../types/blog';

export function normalizeSocialText(text: string): string {
  return text.replace(/\r\n?/g, '\n').trim();
}

export function withArticleUrl(text: string, articleUrl?: string | null): string {
  text = normalizeSocialText(text);
  return !text || !articleUrl || text.toLowerCase().includes(articleUrl.toLowerCase())
    ? text
    : `${text}\n\n${articleUrl}`;
}

export function socialPreviewText(form: CreateBlogPostPayload, articleUrl?: string | null) {
  return {
    linkedIn: withArticleUrl(form.linkedInCopy ?? '', articleUrl),
    x: withArticleUrl(form.xCopy ?? '', articleUrl),
  };
}
