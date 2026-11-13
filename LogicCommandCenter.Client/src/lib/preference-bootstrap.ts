import { SITE_CONTROL_STATE_KEY } from './site-control-state';

// This small script runs before CSS/markup paint, without React or app imports.
export const preferenceBootstrap = String.raw`(()=>{
 const root=document.documentElement, locales=['en','bg','de','uk','ru'];
 let locale='en',preference='system';
 try {locale=localStorage.getItem('lcc-locale')||'en';preference=localStorage.getItem('lcc-theme-mode')||'system'} catch {}
 if(!locales.includes(locale))locale='en';
 if(!['system','light','dark'].includes(preference))preference='system';
 if(location.pathname==='/'){root.dataset.localeRedirect='true';location.replace('/'+locale+'/'+location.search+location.hash);return}
 const explicit=/^\/(en|bg|de|uk|ru)\/?$/.exec(location.pathname);
 if(explicit){locale=explicit[1];try{localStorage.setItem('lcc-locale',locale)}catch{}}
 root.lang=locale;
 const apply=()=>{const theme=preference==='light'||preference==='dark'?preference:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';root.dataset.theme=theme;root.dataset.themePreference=preference;root.classList.toggle('dark',theme==='dark');root.style.colorScheme=theme};
 apply();matchMedia('(prefers-color-scheme: light)').addEventListener('change',()=>{if(!window.__portfolioBoot?.ready&&preference==='system')apply()});
 let controls={assistantOpen:false};
 try{controls=JSON.parse(sessionStorage.getItem('${SITE_CONTROL_STATE_KEY}')||'null')||controls}catch{}
 const boot=window.__portfolioBoot={ready:false,action:null,start:null,explore:false,exploration:[],assistantOpen:controls.assistantOpen===true};
 const persistControls=()=>{try{sessionStorage.setItem('${SITE_CONTROL_STATE_KEY}',JSON.stringify({assistantOpen:boot.assistantOpen}))}catch{}};
 document.addEventListener('click',event=>{
  if(boot.ready)return;
  const button=event.target.closest?.('[data-explore-trigger],[data-theme-toggle],[data-portfolio-action],[data-assistant-toggle]');if(!button)return;
  if(button.hasAttribute('data-explore-trigger')){boot.explore=true;boot.start?.();return}
  if(button.hasAttribute('data-assistant-toggle')){boot.assistantOpen=!boot.assistantOpen;persistControls();button.setAttribute('aria-pressed',String(boot.assistantOpen));boot.start?.();return}
  if(button.hasAttribute('data-theme-toggle')){
   const current=preference==='system'?root.dataset.theme:preference;preference=current==='light'?'dark':'light';apply();const next=preference==='light'?'Dark':'Light',label=button.dataset['label'+next];button.setAttribute('aria-label',label);const tooltip=button.querySelector('[data-dock-label]');if(tooltip)tooltip.textContent=label;boot.exploration.push('controls.theme');try{localStorage.setItem('lcc-theme-mode',preference)}catch{}
  }else{boot.action=button.dataset.portfolioAction;document.querySelectorAll('[data-portfolio-action="'+boot.action+'"]').forEach(el=>el.setAttribute('aria-busy','true'));boot.start?.()}
 },true);
})()`;
