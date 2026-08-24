import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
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
import { isProductionSite } from './site'
import { Toaster } from 'sonner'

const UMAMI_WEBSITE_ID = '082843d2-56bc-49bf-b4fa-ada8b52241ca'

function loadUmami() {
  if (!isProductionSite()) return
  if (document.querySelector(`script[data-website-id="${UMAMI_WEBSITE_ID}"]`)) return
  const s = document.createElement('script')
  s.defer = true
  s.src = 'https://analytics.oleksandr-vinichenko.xyz/script.js'
  s.dataset.websiteId = UMAMI_WEBSITE_ID
  document.head.appendChild(s)
}

loadUmami()

function RootShell() {
  const hideBlog = isProductionSite()

  return (
    <>
      <Toaster
        position="bottom-left"
        theme="system"
        toastOptions={{
          unstyled: true,
          classNames: {
            toast: 'toast-custom',
            title: 'toast-title',
            description: 'toast-description',
            actionButton: 'toast-action',
          },
        }}
      />
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/auth/callback" element={<App />} />
        <Route path="/issues" element={<IssueListPage />} />
        <Route path="/issues/new" element={<NewIssuePage />} />
        <Route path="/issues/:id" element={<IssueDetailPage />} />
        {hideBlog ? (
          <Route path="/blog/*" element={<Navigate to="/" replace />} />
        ) : (
          <>
            <Route path="/blog" element={<BlogIndexPage />} />
            <Route path="/blog/admin" element={<BlogAdminPage />} />
            <Route path="/blog/admin/:id" element={<BlogAdminPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
          </>
        )}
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
