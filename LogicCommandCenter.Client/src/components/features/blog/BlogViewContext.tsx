import { createContext, useContext, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';

const BlogViewContext = createContext({ visitorView: false, setVisitorView: (_value: boolean) => {} });

export function BlogViewProvider({ children }: { children: ReactNode }) {
  const [visitorView, setVisitorView] = useState(false);
  return <BlogViewContext.Provider value={{ visitorView, setVisitorView }}>{children}</BlogViewContext.Provider>;
}

export function useBlogView() {
  const view = useContext(BlogViewContext);
  const { user } = useAuth();
  const { pathname } = useLocation();
  return { ...view, visitorView: Boolean(user?.isAdmin && view.visitorView && !pathname.startsWith('/blog/admin')) };
}

// Preview public requests and engagement without changing the real admin session.
export function useBlogAuth() {
  const auth = useAuth();
  const { visitorView } = useBlogView();
  return visitorView ? { ...auth, user: null, token: null } : auth;
}
