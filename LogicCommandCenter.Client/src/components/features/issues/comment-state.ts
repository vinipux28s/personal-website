import { normalizeComment } from '../../../types/guestbook';
import type { Comment } from '../../../types/guestbook';

type MergeableComment = Partial<Comment> & Pick<Comment, 'id'>;

const hasOwn = <T extends object>(value: T, key: keyof any): boolean =>
  Object.prototype.hasOwnProperty.call(value, key);

export const mergeCommentState = <T extends MergeableComment>(existing: Comment | undefined, incoming: T): Comment => {
  const base = existing ?? (incoming as Comment);

  return normalizeComment({
    ...base,
    ...incoming,
    reactions: hasOwn(incoming, 'reactions') ? incoming.reactions ?? [] : existing?.reactions ?? [],
    replies: hasOwn(incoming, 'replies') ? incoming.replies ?? [] : existing?.replies ?? [],
    user: hasOwn(incoming, 'user') ? incoming.user : existing?.user,
    assignee: hasOwn(incoming, 'assignee') ? incoming.assignee ?? undefined : existing?.assignee,
    labels: hasOwn(incoming, 'labels') ? incoming.labels ?? [] : existing?.labels ?? [],
    projects: hasOwn(incoming, 'projects') ? incoming.projects ?? [] : existing?.projects ?? [],
    timelineEvents: hasOwn(incoming, 'timelineEvents') ? incoming.timelineEvents ?? [] : existing?.timelineEvents ?? [],
  });
};

export const mergeCommentCollection = <T extends MergeableComment>(comments: Comment[], incoming: T): Comment[] =>
  comments.map((comment) => (comment.id === incoming.id ? mergeCommentState(comment, incoming) : comment));
