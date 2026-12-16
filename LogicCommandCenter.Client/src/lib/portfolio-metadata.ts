import { getSiteCopy, type SiteLocale } from '../i18n/site-copy';
import { portfolioHref } from './portfolio-routing';
import portrait from '../assets/profile-432.webp';

export function portfolioMetadata(locale: SiteLocale) {
  const { hero } = getSiteCopy(locale);
  const title = 'Oleksandr Vinichenko · ' + hero.role;
  const origin = 'https://oleksandr-vinichenko.com';
  return {
    title,
    description: hero.bio,
    properties: {
      'og:title': title,
      'og:description': hero.bio,
      'og:type': 'website',
      'og:url': origin + portfolioHref(locale),
      'og:image': origin + portrait,
      'og:image:alt': 'Oleksandr Vinichenko',
    },
  };
}
