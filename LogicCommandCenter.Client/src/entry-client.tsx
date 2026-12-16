import { lazy } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Providers, Shell, ApplicationRoutes } from './Root'
import { readRenderState } from './lib/render-state'
import { isPortfolioPath } from './lib/portfolio-routing'
import { preparePortfolioSections } from './lib/portfolio-sections'
import './styles/index.css'
import { loadSiteAnalytics } from './lib/site-analytics'
import { preparePortfolioStyles } from './lib/portfolio-styles'

const loadPortfolio = async () => {
  const module = await import('./App')
  if (!document.getElementById('portfolio-state')) await preparePortfolioSections()
  return module
}
// Start the home chunk before React renders the route's loading fallback.
const portfolioPromise = (isPortfolioPath(window.location.pathname) || window.location.pathname === '/auth/callback') ? loadPortfolio() : undefined
const App = lazy(() => portfolioPromise ?? loadPortfolio())
if (!window.location.pathname.startsWith('/demo/')) loadSiteAnalytics()

async function mount() {
  await preparePortfolioStyles()
  const state = readRenderState()
  // Resolve the portfolio graph before hydrating its completed server boundary.
  // Provider restoration effects must not update a still-dehydrated boundary,
  // which would make React replace the static DOM with a client render.
  const onPortfolio = isPortfolioPath(window.location.pathname) || window.location.pathname === '/auth/callback'
  const Portfolio = onPortfolio ? (await loadPortfolio()).default : App
  const sections = onPortfolio ? await preparePortfolioSections() : undefined
  const tree = <Providers state={state} sections={sections}><BrowserRouter><Shell><ApplicationRoutes Portfolio={Portfolio} /></Shell></BrowserRouter></Providers>
  const root = document.getElementById('root')!
  if (state) hydrateRoot(root, tree, { identifierPrefix: state.identifierPrefix,
    onRecoverableError: error => console.error('Hydration failed:', error),
  })
  else createRoot(root).render(tree)
}
mount().catch(error => console.error('Hydration startup failed:', error))
