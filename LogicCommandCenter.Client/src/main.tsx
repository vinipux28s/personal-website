import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './styles/index.css'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { SiteLocaleProvider } from './i18n/locale-context'
import { IssueListPage } from './components/features/issues/pages/IssueListPage'
import { IssueDetailPage } from './components/features/issues/pages/IssueDetailPage'
import { NewIssuePage } from './components/features/issues/pages/NewIssuePage'
import { BlogIndexPage } from './components/features/blog/BlogIndexPage'
import { BlogPostPage } from './components/features/blog/BlogPostPage'
import { BlogAdminPage } from './components/features/blog/BlogAdminPage'
import { Toaster } from 'sonner'

function RootShell() {
  return (
    <>
      <Toaster position="bottom-left" theme="system" />
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/auth/callback" element={<App />} />
        <Route path="/issues" element={<IssueListPage />} />
        <Route path="/issues/new" element={<NewIssuePage />} />
        <Route path="/issues/:id" element={<IssueDetailPage />} />
        <Route path="/blog" element={<BlogIndexPage />} />
        <Route path="/blog/admin" element={<BlogAdminPage />} />
        <Route path="/blog/admin/:id" element={<BlogAdminPage />} />
        <Route path="/blog/:slug" element={<BlogPostPage />} />
      </Routes>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SiteLocaleProvider>
      <AuthProvider>
        <BrowserRouter>
          <RootShell />
        </BrowserRouter>
      </AuthProvider>
    </SiteLocaleProvider>
  </StrictMode>,
)
