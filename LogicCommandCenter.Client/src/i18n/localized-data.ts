import type { SiteLocale } from './site-copy';
import { getBackgroundItems } from './data/background';
import { getAchievementTranslations, getCategoryLabel, getScopeLabel } from './data/achievements';
import { getProjectTranslations } from './data/projects';
import { achievementsData, type AchievementRecord, type AchievementCategory } from '../components/features/dashboard/achievement-data';
import { projectsData, type ProjectData } from '../components/features/projects/projects-data';

type ProjectTranslation = Partial<
  Pick<ProjectData, 'title' | 'description' | 'longDescription' | 'features' | 'bullets' | 'metrics'> & {
    media?: Array<{ caption?: string }>;
  }
>;

function mergeProject(base: ProjectData, overlay?: ProjectTranslation): ProjectData {
  if (!overlay) {
    return base;
  }

  return {
    ...base,
    title: overlay.title ?? base.title,
    description: overlay.description ?? base.description,
    longDescription: overlay.longDescription ?? base.longDescription,
    features: overlay.features ?? base.features,
    bullets: overlay.bullets ?? base.bullets,
    metrics: overlay.metrics ?? base.metrics,
    media: base.media?.map((item, index) => ({
      ...item,
      caption: overlay.media?.[index]?.caption ?? item.caption,
    })),
  };
}

type AchievementTranslation = Partial<
  Pick<AchievementRecord, 'title' | 'description' | 'longDescription' | 'bullets' | 'metrics' | 'issuer'> & {
    media?: Array<{ caption?: string }>;
  }
>;

function mergeAchievement(base: AchievementRecord, overlay?: AchievementTranslation): AchievementRecord {
  if (!overlay) {
    return base;
  }

  return {
    ...base,
    title: overlay.title ?? base.title,
    description: overlay.description ?? base.description,
    longDescription: overlay.longDescription ?? base.longDescription,
    bullets: overlay.bullets ?? base.bullets,
    metrics: overlay.metrics ?? base.metrics,
    issuer: overlay.issuer ?? base.issuer,
    media: base.media?.map((item, index) => ({
      ...item,
      caption: overlay.media?.[index]?.caption ?? item.caption,
    })),
  };
}

export function getProjectsData(locale: SiteLocale): ProjectData[] {
  const translations = getProjectTranslations(locale);

  return projectsData.map((project) => mergeProject(project, translations[project.id]));
}

export function getAchievementsData(locale: SiteLocale): AchievementRecord[] {
  const translations = getAchievementTranslations(locale);

  return achievementsData.map((achievement) => mergeAchievement(achievement, translations[achievement.id]));
}

export function getAchievementCategoryLabel(locale: SiteLocale, category: AchievementCategory) {
  return getCategoryLabel(locale, category);
}

export function getAchievementScopeLabel(locale: SiteLocale, scope: AchievementRecord['scope']) {
  return getScopeLabel(locale, scope);
}

export { getBackgroundItems, getBackgroundTimelineItems } from './data/background';
