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

function RootShell() {
  return (
    <>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/auth/callback" element={<App />} />
        <Route path="/issues" element={<IssueListPage />} />
        <Route path="/issues/new" element={<NewIssuePage />} />
        <Route path="/issues/:id" element={<IssueDetailPage />} />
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
