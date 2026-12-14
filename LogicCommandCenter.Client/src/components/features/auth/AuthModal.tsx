import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { Github, X } from 'lucide-react';
import { FcGoogle } from 'react-icons/fc';
import { useSiteLocale } from '../../../i18n/locale-context';
import { portfolioPolishCopy } from '../../../i18n/portfolio-polish-copy';
import { useLiquidGlassRef } from '../../../hooks/useLiquidGlass';
import './auth-modal.css';

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type AuthMode = 'login' | 'signup';
export type AuthProviderName = 'github' | 'google';

export function AuthModal({ open, onClose, onProvider }: {
  open: boolean;
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
  onProvider: (provider: AuthProviderName) => void;
}) {
  const { copy, locale } = useSiteLocale();
  const text = portfolioPolishCopy(locale);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const description = useId();

  // Open the native <dialog> BEFORE attaching liquid glass so the panel already
  // has non-zero layout dimensions on frame 0 and builds its optical filter synchronously.
  useIsoLayoutEffect(() => {
    const element = dialog.current;
    if (!element || !open) return;
    const trigger = document.activeElement as HTMLElement | null;
    element.showModal();
    return () => {
      element.close();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [open]);

  const panelGlassRef = useLiquidGlassRef<HTMLDivElement>({
    material: 'regular',
    refraction: 18,
    dispersion: 0.08,
    blur: 1,
    interactive: false,
  }, open);
  const googleGlassRef = useLiquidGlassRef<HTMLButtonElement>({
    material: 'clear',
    refraction: 14,
    dispersion: 0.1,
    blur: 0.8,
    interactive: true,
    elastic: true,
  }, open);
  const githubGlassRef = useLiquidGlassRef<HTMLButtonElement>({
    material: 'clear',
    refraction: 14,
    dispersion: 0.1,
    blur: 0.8,
    interactive: true,
    elastic: true,
  }, open);

  return (
    <dialog ref={dialog} className="auth-dialog" aria-labelledby={title} aria-describedby={description}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onKeyDown={event => {
        if (event.key !== 'Tab') return;
        const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if ((!event.shiftKey && document.activeElement === last) || (event.shiftKey && document.activeElement === first)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={panelGlassRef} className="auth-panel liquid-glass-modal">
        <button type="button" className="auth-close liquid-glass-pill" aria-label={text.close} onClick={onClose}>
          <X aria-hidden="true" size={18} />
        </button>
        <h2 id={title}>{text.signIn}</h2>
        <p id={description} className="auth-intro">{copy.auth.signInSubtitle}</p>
        <div className="auth-providers">
          <button ref={googleGlassRef} type="button" className="liquid-glass-pill" autoFocus onClick={() => onProvider('google')}>
            <FcGoogle aria-hidden="true" size={20} />{copy.auth.continueWithGoogle}
          </button>
          <button ref={githubGlassRef} type="button" className="liquid-glass-pill" onClick={() => onProvider('github')}>
            <Github aria-hidden="true" size={20} />{copy.auth.continueWithGitHub}
          </button>
        </div>
        <p className="auth-account">{text.account}</p>
        <p className="auth-privacy">{copy.auth.privacyNote}</p>
      </div>
    </dialog>
  );
}
