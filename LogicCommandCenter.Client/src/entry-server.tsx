import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App';
import { Providers, Shell, ApplicationRoutes } from './Root';
import type { RenderState } from './lib/render-state';
import { AchievementVault } from './components/features/dashboard/AchievementVault';
import { ExperienceEducation } from './components/features/background/ExperienceEducation';
import { FeedbackSection } from './components/features/issues/FeedbackSection';
import { ProjectsSection } from './components/features/projects/ProjectSlider';
import { IslandTree, PortfolioIsland, PrerenderIslandContext, type IslandName, type IslandProps } from './lib/portfolio-island';
import type { ComponentType } from 'react';
export { preferenceBootstrap } from './lib/preference-bootstrap';

export function render(state: RenderState) {
  const location = `/${state.locale}/`;
  const island = (name: IslandName, Component: ComponentType<any>, props: IslandProps) => renderToString(
    <StaticRouter location={location}><IslandTree state={state} Component={Component} props={props} /></StaticRouter>,
    { identifierPrefix: `${state.identifierPrefix}${name}-` },
  );
  const sections = {
    AchievementVault: () => <PortfolioIsland name="achievements" Component={AchievementVault} />,
    ExperienceEducation: () => <PortfolioIsland name="background" Component={ExperienceEducation} />,
    FeedbackSection: () => <PortfolioIsland name="contact" Component={FeedbackSection} />,
    ProjectsSection: (props: { active?: boolean; requestedProject?: { target: string } }) => <PortfolioIsland name="projects" Component={ProjectsSection} props={props} />,
  };
  return renderToString(<PrerenderIslandContext.Provider value={island}><Providers state={state} sections={sections}><StaticRouter location={location}>
    <Shell><ApplicationRoutes Portfolio={App} /></Shell>
  </StaticRouter></Providers></PrerenderIslandContext.Provider>, { identifierPrefix: state.identifierPrefix });
}
