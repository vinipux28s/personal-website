import type { Comment } from '../../../types/guestbook';

export const ADMIN_EMAIL = 'viniwell2807@gmail.com';

export function isAdminAuthor(comment?: Pick<Comment, 'authorEmail' | 'user'> | null): boolean {
  if (!comment) return false;
  return Boolean(
    comment.user?.isAdmin ||
    (comment.authorEmail && comment.authorEmail.toLowerCase() === ADMIN_EMAIL)
  );
}
