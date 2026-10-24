export const exploreLabels = { en: 'Explore', bg: 'Разгледай', de: 'Entdecken', uk: 'Огляд', ru: 'Обзор' };
export const explorationGroups = ['sections', 'background', 'projects', 'vault', 'map', 'status', 'controls', 'assistant', 'contact', 'blog', 'article', 'issues', 'community'] as const;
export type ExplorationGroup = typeof explorationGroups[number];
export const explorationSteps = [
  ['sections.about', true, 'section:about'], ['sections.background', true, 'section:background'],
  ['sections.projects', true, 'section:projects'], ['sections.achievements', true, 'section:achievements'], ['sections.contact', true, 'section:contact'],
  ['background.filter', true, 'section:background'], ['background.open', true, 'section:background'],
  ['projects.navigate', true, 'section:projects'], ['projects.open', true, 'section:projects'],
  ['projects.autoplay', false, 'section:projects'], ['projects.media', false, 'section:projects'], ['projects.zoom', false, 'section:projects'], ['projects.video', false, 'section:projects'], ['projects.pdf', false, 'section:projects'], ['projects.link', false, 'section:projects'],
  ['vault.search', true, 'section:achievements'], ['vault.category', true, 'section:achievements'], ['vault.featured', true, 'section:achievements'], ['vault.open', true, 'section:achievements'], ['vault.media', false, 'section:achievements'], ['vault.link', false, 'section:achievements'],
  ['map.open', false, 'section:about'], ['map.move', false, 'section:about'],
  ['status.open', true, 'panel:status'], ['status.data', false, 'panel:status'], ['status.refresh', false, 'panel:status'], ['status.link', false, 'panel:status'], ['status.feedback', false, 'panel:status'],
  ['controls.open', true, 'controls'], ['controls.theme', true, 'controls'], ['controls.language', true, 'controls'],
  ['assistant.open', true, 'panel:assistant'], ['assistant.reply', false, 'panel:assistant'], ['assistant.action', false, 'panel:assistant'],
  ['contact.open', true, 'panel:contact'], ['contact.cv', false, 'section:contact'], ['contact.schedule', false, 'section:contact'], ['contact.social', false, 'section:contact'], ['contact.message', false, 'panel:contact'],
  ['blog.visit', true, 'route:/blog'], ['blog.search', false, 'route:/blog'], ['blog.tag', false, 'route:/blog'], ['blog.latest', false, 'section:about'], ['blog.article', false, 'route:/blog'],
  ['article.toc', false, 'route:/blog'], ['article.progress', false, 'route:/blog'], ['article.gallery', false, 'route:/blog'], ['article.copy', false, 'route:/blog'], ['article.share', false, 'route:/blog'], ['article.reactions', false, 'route:/blog'],
  ['issues.visit', true, 'section:contact'], ['issues.search', false, 'section:contact'], ['issues.filter', false, 'section:contact'], ['issues.sort', false, 'section:contact'], ['issues.detail', false, 'section:contact'], ['issues.share', false, 'section:contact'],
  ['community.signin', false, 'section:contact'], ['community.react', false, 'section:contact'], ['community.comment', false, 'section:contact'], ['community.reply', false, 'section:contact'], ['community.create', false, 'section:contact'], ['community.manage', false, 'section:contact'],
] as const;
export type ExplorationStep = typeof explorationSteps[number][0];
export const requiredSteps = explorationSteps.filter(step => step[1]).map(step => step[0]);
