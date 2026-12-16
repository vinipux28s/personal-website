import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App';
import { Providers, Shell, ApplicationRoutes } from './Root';
import type { RenderState } from './lib/render-state';
import { AchievementVault } from './components/features/dashboard/AchievementVault';
import { ExperienceEducation } from './components/features/background/ExperienceEducation';
import { ProjectsSection } from './components/features/projects/ProjectsSection';
export { portfolioMetadata } from './lib/portfolio-metadata';
export { portfolioLocales } from './lib/portfolio-routing';
export { preferenceBootstrap } from './lib/preference-bootstrap';

export function render(state: RenderState) {
  const location = `/${state.locale}/`;
  const sections = {
    AchievementVault,
    ExperienceEducation,
    ProjectsSection,
  };
  return renderToString(<Providers state={state} sections={sections}><StaticRouter location={location}>
    <Shell><ApplicationRoutes Portfolio={App} /></Shell>
  </StaticRouter></Providers>, { identifierPrefix: state.identifierPrefix });
}
