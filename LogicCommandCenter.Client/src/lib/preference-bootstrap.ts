// This small script runs before CSS/markup paint, without React or app imports.
export const preferenceBootstrap = String.raw`(()=>{
 const root=document.documentElement, locales=['en','bg','de','uk','ru'];
 let locale='en',preference='system';
 try {locale=localStorage.getItem('lcc-locale')||'en';preference=localStorage.getItem('lcc-theme-mode')||'system'} catch {}
 if(!locales.includes(locale))locale='en';
 if(!['system','light','dark'].includes(preference))preference='system';
 if(location.pathname==='/'){location.replace('/'+locale+'/'+location.search+location.hash);return}
 const explicit=/^\/(en|bg|de|uk|ru)\/?$/.exec(location.pathname);
 if(explicit){locale=explicit[1];try{localStorage.setItem('lcc-locale',locale)}catch{}}
 root.lang=locale;
 const apply=()=>{const theme=preference==='light'||preference==='dark'?preference:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';root.dataset.theme=theme;root.dataset.themePreference=preference;root.classList.toggle('dark',theme==='dark');root.style.colorScheme=theme};
 apply();matchMedia('(prefers-color-scheme: light)').addEventListener('change',()=>{if(!window.__portfolioBoot?.ready&&preference==='system')apply()});
 const boot=window.__portfolioBoot={ready:false,action:null,start:null,controlsOpen:false};
 document.addEventListener('click',event=>{
  if(boot.ready)return;
  const anchor=event.target.closest?.('a[href^="#"]');
  if(anchor){const id=anchor.hash.slice(1);if(['about','background','projects','achievements','contact'].includes(id)){const pane=document.querySelector('[data-section-id="'+id+'"]'),template=pane?.querySelector('template[data-portfolio-pane]');if(template)pane.append(template.content)}}
  const button=event.target.closest?.('[data-theme-toggle],[data-portfolio-action],[data-site-controls-trigger]');if(!button)return;
  if(button.hasAttribute('data-site-controls-trigger')){
   boot.controlsOpen=!boot.controlsOpen;root.dataset.controlsOpen=String(boot.controlsOpen);button.setAttribute('aria-expanded',String(boot.controlsOpen));button.setAttribute('aria-label',button.dataset[boot.controlsOpen?'collapseLabel':'openLabel']);
   const panel=document.querySelector('[data-native-controls-panel]');panel?.setAttribute('aria-hidden',String(!boot.controlsOpen));panel?.classList.toggle('overflow-visible',boot.controlsOpen);panel?.classList.toggle('overflow-hidden',!boot.controlsOpen);panel?.classList.toggle('pointer-events-auto',boot.controlsOpen);panel?.classList.toggle('pointer-events-none',!boot.controlsOpen);return;
  }
  if(button.hasAttribute('data-theme-toggle')){
   preference=preference==='system'?'light':preference==='light'?'dark':'system';apply();try{localStorage.setItem('lcc-theme-mode',preference)}catch{}
  }else{boot.action=button.dataset.portfolioAction;document.querySelectorAll('[data-portfolio-action="'+boot.action+'"]').forEach(el=>el.setAttribute('aria-busy','true'));boot.start?.()}
 },true);
})()`;
