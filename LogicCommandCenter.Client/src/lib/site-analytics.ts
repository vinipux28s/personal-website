import { isProductionSite } from '../site';

const websiteId = '082843d2-56bc-49bf-b4fa-ada8b52241ca';
export function loadSiteAnalytics() {
  if (!isProductionSite() || document.querySelector(`script[data-website-id="${websiteId}"]`)) return;
  const script = document.createElement('script');
  script.defer = true;
  script.src = 'https://analytics.oleksandr-vinichenko.com/script.js';
  script.dataset.websiteId = websiteId;
  document.head.append(script);
}
