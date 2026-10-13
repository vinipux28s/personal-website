import { createContext, lazy, useContext, type ComponentType } from 'react';
import { isPortfolioPath } from './portfolio-routing';

export type PortfolioSections = {
  AchievementVault: ComponentType;
  ExperienceEducation: ComponentType;
  FeedbackSection: ComponentType;
  ProjectsSection: ComponentType<{ active?: boolean; requestedProject?: { target: string } }>;
};
const loaders = {
  AchievementVault: () => import('../components/features/dashboard/AchievementVault').then(module => ({ default: module.AchievementVault })),
  ExperienceEducation: () => import('../components/features/background/ExperienceEducation').then(module => ({ default: module.ExperienceEducation })),
  FeedbackSection: () => import('../components/features/issues/FeedbackSection').then(module => ({ default: module.FeedbackSection })),
  ProjectsSection: () => import('../components/features/projects/ProjectSlider').then(module => ({ default: module.ProjectsSection })),
};
let prepared: Promise<PortfolioSections> | undefined;
export function preparePortfolioSections() {
  // Hydrate completed static boundaries with the actual components. Artificially
  // suspending them until selection lets subsequent updates erase their HTML.
  return prepared ??= Promise.all(Object.entries(loaders).map(async ([name, load]) => [name, (await load()).default]))
    .then(entries => Object.fromEntries(entries) as PortfolioSections);
}
const clientSections: PortfolioSections = {
  AchievementVault: lazy(loaders.AchievementVault),
  ExperienceEducation: lazy(loaders.ExperienceEducation),
  FeedbackSection: lazy(loaders.FeedbackSection),
  ProjectsSection: lazy(loaders.ProjectsSection),
};
if (!import.meta.env.SSR && (isPortfolioPath(window.location.pathname) || window.location.pathname === '/auth/callback')) preparePortfolioSections();
export const PortfolioSectionsContext = createContext(clientSections);
export function usePortfolioSections() { return useContext(PortfolioSectionsContext); }
