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
 // Capture intent during module loading; replay once React handlers are mounted.
 boot.clicks=[];
 document.addEventListener('click',event=>{
  if(boot.ready||event.defaultPrevented||event.button!==0)return;
  const target=event.target.closest?.('button,[role="button"],input,select,textarea');
  if(!target||!target.closest('#root'))return;
  event.preventDefault();event.stopImmediatePropagation();
  boot.clicks.push(target);boot.start?.();
 },true);
 for(const type of ['pointerover','focusin','pointerdown','keydown'])document.addEventListener(type,()=>{if(!boot.ready)boot.start?.()},{capture:true,passive:true});
})()`;
