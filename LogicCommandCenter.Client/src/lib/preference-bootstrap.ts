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
 const boot=window.__portfolioBoot={ready:false,start:null};
 // Native language selection can finish before the client module downloads.
 document.addEventListener('change',event=>{
  if(boot.ready||!event.target.matches?.('select[data-locale-toggle]'))return;
  const next=event.target.value;
  if(!locales.includes(next)||next===locale)return;
  event.stopImmediatePropagation();
  location.assign('/'+next+'/'+location.search+location.hash);
 },true);
 // Capture intent during module loading; replay once React handlers are mounted.
 boot.clicks=[];
 document.addEventListener('click',event=>{
  if(boot.ready||event.defaultPrevented||event.button!==0)return;
  const target=event.target.closest?.('button,[role="button"]');
  if(!target||!target.closest('#root'))return;
  event.preventDefault();event.stopImmediatePropagation();
  boot.clicks.push(target);boot.start?.();
 },true);
 for(const type of ['pointerover','focusin','pointerdown','keydown'])document.addEventListener(type,()=>{if(!boot.ready)boot.start?.()},{capture:true,passive:true});
})()`;
