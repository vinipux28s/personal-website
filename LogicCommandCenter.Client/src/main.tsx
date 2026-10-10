import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './styles/index.css'
import { AuthProvider } from './context/AuthContext'
import { SiteLocaleProvider } from './i18n/locale-context'
import { BlogViewProvider } from './components/features/blog/BlogViewContext'
import { isProductionSite } from './site'
import { Toaster } from 'sonner'
import { SiteControls } from './components/features/controls/SiteControls'
import { useThemeMode } from './hooks/useThemeMode'
import { useBlogCopy } from './i18n/blog-copy'

const App = lazy(() => import('./App'))
const IssueListPage = lazy(() => import('./components/features/issues/pages/IssueListPage').then(module => ({ default: module.IssueListPage })))
const IssueDetailPage = lazy(() => import('./components/features/issues/pages/IssueDetailPage').then(module => ({ default: module.IssueDetailPage })))
const NewIssuePage = lazy(() => import('./components/features/issues/pages/NewIssuePage').then(module => ({ default: module.NewIssuePage })))
const BlogIndexPage = lazy(() => import('./components/features/blog/BlogIndexPage').then(module => ({ default: module.BlogIndexPage })))
const BlogPostPage = lazy(() => import('./components/features/blog/BlogPostPage').then(module => ({ default: module.BlogPostPage })))
const BlogAdminPage = lazy(() => import('./components/features/blog/BlogAdminPage').then(module => ({ default: module.BlogAdminPage })))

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
  const { themeMode } = useThemeMode()
  const { t } = useBlogCopy()
  return (
    <>
      <Toaster position="bottom-left" theme={themeMode} />
      <SiteControls />
      <Suspense fallback={<div role="status" className="grid min-h-screen place-items-center" style={{ backgroundColor: themeMode === 'light' ? '#f7fafc' : '#0a0a0f', color: themeMode === 'light' ? '#64748b' : '#9ca3af' }}>{t('Loading…')}</div>}>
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
      </Suspense>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SiteLocaleProvider>
      <AuthProvider>
        <BrowserRouter>
          <BlogViewProvider>
            <RootShell />
          </BlogViewProvider>
        </BrowserRouter>
      </AuthProvider>
    </SiteLocaleProvider>
  </StrictMode>,
)
