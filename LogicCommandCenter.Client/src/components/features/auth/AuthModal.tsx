import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Github, LogIn, UserPlus, X } from 'lucide-react';
import { FcGoogle } from 'react-icons/fc';
import { useSiteLocale } from '../../../i18n/locale-context';
import {
  readSystemThemeMode,
  readThemePreference,
  resolveThemeMode,
  type ResolvedThemeMode,
} from '../../../lib/theme-preference';

export type AuthMode = 'login' | 'signup';
export type AuthProviderName = 'github' | 'google';

/** Tracks the resolved site theme without re-applying it to the document. */
function useResolvedTheme(): ResolvedThemeMode {
  const [themeMode, setThemeMode] = useState<ResolvedThemeMode>(() =>
    resolveThemeMode(readThemePreference(), readSystemThemeMode()),
  );

  useEffect(() => {
    const onTheme = (event: Event) => {
      const detail = (event as CustomEvent<{ themeMode: ResolvedThemeMode }>).detail;
      if (detail?.themeMode) setThemeMode(detail.themeMode);
    };
    window.addEventListener('lcc:theme-change', onTheme);
    return () => window.removeEventListener('lcc:theme-change', onTheme);
  }, []);

  return themeMode;
}

/**
 * OAuth login/signup modal. Both modes hit the same OAuth upsert flow on the
 * backend; the toggle only changes the copy so first-time visitors are not
 * confused by "sign in" wording.
 */
export function AuthModal({
  open,
  mode,
  onModeChange,
  onClose,
  onProvider,
}: {
  open: boolean;
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
  onProvider: (provider: AuthProviderName) => void;
}) {
  const { copy } = useSiteLocale();
  const isLight = useResolvedTheme() === 'light';

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const auth = copy.auth;
  const isLogin = mode === 'login';

  const panelClass = isLight
    ? 'border-slate-200/80 bg-white/95 text-slate-950 shadow-[0_24px_70px_rgba(15,23,42,0.14)]'
    : 'border-white/10 bg-[#0a0a0f]/95 text-white shadow-2xl';
  const mutedClass = isLight ? 'text-slate-600' : 'text-gray-400';
  const quietClass = isLight ? 'text-slate-500' : 'text-gray-500';
  const providerButtonClass = isLight
    ? 'border-slate-200 bg-white text-slate-800 hover:border-[#0070f3]/40 hover:bg-slate-50'
    : 'border-white/10 bg-white/5 text-white hover:border-[#0070f3]/40 hover:bg-white/10';
  const closeButtonClass = isLight
    ? 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
    : 'text-gray-400 hover:bg-white/10 hover:text-white';

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={isLogin ? auth.signInTitle : auth.signUpTitle}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.2, 0.9, 0.25, 1] }}
            className={`relative w-full max-w-sm overflow-hidden rounded-2xl border backdrop-blur-xl ${panelClass}`}
          >
            <div className="absolute -right-20 -top-20 h-40 w-40 rounded-full bg-[#0070f3]/20 blur-3xl" />

            <div className="relative p-6">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className={`absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${closeButtonClass}`}
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mb-6 flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0070f3] to-[#00c3ff] shadow-lg">
                  {isLogin ? (
                    <LogIn className="h-5 w-5 text-white" />
                  ) : (
                    <UserPlus className="h-5 w-5 text-white" />
                  )}
                </div>
                <div className="min-w-0 pt-0.5">
                  <h2 className="text-lg font-semibold leading-tight">
                    {isLogin ? auth.signInTitle : auth.signUpTitle}
                  </h2>
                  <p className={`mt-1 text-sm ${mutedClass}`}>
                    {isLogin ? auth.signInSubtitle : auth.signUpSubtitle}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => onProvider('github')}
                  className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${providerButtonClass}`}
                >
                  <Github className="h-[18px] w-[18px]" />
                  {auth.continueWithGitHub}
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => onProvider('google')}
                  className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${providerButtonClass}`}
                >
                  <FcGoogle className="h-[18px] w-[18px]" />
                  {auth.continueWithGoogle}
                </motion.button>
              </div>

              <button
                type="button"
                onClick={() => onModeChange(isLogin ? 'signup' : 'login')}
                className="mt-5 block w-full text-center text-xs font-medium text-[#0070f3] transition-colors hover:text-[#66b3ff]"
              >
                {isLogin ? auth.switchToSignUp : auth.switchToSignIn}
              </button>

              <p className={`mt-4 text-center text-[11px] ${quietClass}`}>{auth.privacyNote}</p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
