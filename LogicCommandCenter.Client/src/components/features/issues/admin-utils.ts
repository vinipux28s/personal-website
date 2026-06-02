import type { Comment } from '../../../types/guestbook';

export const ADMIN_EMAIL = 'viniwell2807@gmail.com';

type UserLike = {
  id?: string | null;
  isAdmin?: boolean | null;
} | null | undefined;

export function isAdminAuthor(comment?: Pick<Comment, 'authorEmail' | 'user'> | null): boolean {
  if (!comment) return false;
  return Boolean(
    comment.user?.isAdmin ||
    (comment.authorEmail && comment.authorEmail.toLowerCase() === ADMIN_EMAIL)
  );
}

function idsMatch(left?: string | null, right?: string | null): boolean {
  if (!left || !right) return false;
  return left.toLowerCase() === right.toLowerCase();
}

export function canManageComment(user: UserLike, comment?: Pick<Comment, 'user'> | null): boolean {
  if (!user || !comment) return false;
  return Boolean(user.isAdmin || idsMatch(user.id, comment.user?.id));
}
