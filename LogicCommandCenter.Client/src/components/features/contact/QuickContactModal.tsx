import { recordExploration } from '../../../lib/exploration';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { X, Mail, User, FileText, MessageSquare, Send, AlertCircle } from 'lucide-react';
import { useState, useEffect, useRef, useId } from 'react';
import emailjs from '@emailjs/browser';
import { canSubmit, recordSubmission } from '../../../utils/rateLimiter';
import { useSiteLocale } from '../../../i18n/locale-context';
import { useThemeMode } from '../../../hooks/useThemeMode';

interface QuickContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function QuickContactModal({ isOpen, onClose }: QuickContactModalProps) {
  const { copy } = useSiteLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, [isOpen]);
  const { isLightTheme } = useThemeMode();
  useEffect(() => { if (isOpen) recordExploration('contact.open'); }, [isOpen]);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    honeypot: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const shellClass = isLightTheme
    ? 'border-slate-200/80 bg-white/98 text-slate-950 shadow-[0_24px_70px_rgba(15,23,42,0.14)]'
    : 'border-white/20 bg-[#0a0a0a]/95 text-white shadow-2xl';
  const headerBorderClass = isLightTheme ? 'border-slate-200/80' : 'border-white/10';
  const labelClass = isLightTheme ? 'text-slate-700' : 'text-gray-300';
  const inputClass = isLightTheme
    ? 'w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-all focus:border-[#0070f3]/50 focus:outline-none focus:ring-2 focus:ring-[#0070f3]/20'
    : 'w-full rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-gray-500 backdrop-blur-sm transition-all focus:border-[#0070f3]/50 focus:outline-none focus:ring-2 focus:ring-[#0070f3]/20';
  const cancelButtonClass = isLightTheme
    ? 'flex-1 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 transition-all hover:border-slate-400 hover:bg-slate-100'
    : 'flex-1 rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium backdrop-blur-sm transition-all hover:border-white/30 hover:bg-white/10';
  const closeButtonClass = isLightTheme
    ? 'flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800'
    : 'flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-white/10 hover:text-white';
  const statusTitleClass = isLightTheme ? 'text-lg font-semibold text-slate-950 mb-2' : 'text-lg font-semibold text-white mb-2';
  const statusBodyClass = isLightTheme ? 'text-sm text-slate-600 max-w-sm' : 'text-sm text-gray-400 max-w-sm';

  useEffect(() => {
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
    if (publicKey && publicKey !== 'YOUR_PUBLIC_KEY') {
      emailjs.init(publicKey);
    }
  }, []);

  const prepareCaptcha = () => {
    if (document.querySelector('script[data-contact-captcha]')) return;
    // Only actual form interaction requests the third-party script. Give the
    // focus/input feedback a paint opportunity before starting evaluation.
    requestAnimationFrame(() => setTimeout(() => {
      if (document.querySelector('script[data-contact-captcha]')) return;
      const script = document.createElement('script');
      script.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
      script.async = true;
      script.dataset.contactCaptcha = 'true';
      document.head.appendChild(script);
    }, 0));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.honeypot) {
      return;
    }

    const rateLimitCheck = canSubmit();
    if (!rateLimitCheck.allowed) {
      setSubmitStatus('error');
      setErrorMessage(rateLimitCheck.reason || 'Too many requests');
      setTimeout(() => {
        setSubmitStatus('idle');
        setErrorMessage('');
      }, 5000);
      return;
    }

    setIsSubmitting(true);

    try {
      const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
      const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
      const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

      if (
        !serviceId || serviceId === 'YOUR_SERVICE_ID' ||
        !templateId || templateId === 'YOUR_TEMPLATE_ID' ||
        !publicKey || publicKey === 'YOUR_PUBLIC_KEY'
      ) {
        throw new Error('EmailJS not configured. Please restart dev server after setting up .env file.');
      }

      await emailjs.send(serviceId, templateId, {
        from_name: formData.name,
        from_email: formData.email,
        subject: formData.subject,
        message: formData.message,
        to_name: 'Oleksandr Vinichenko',
      });

      recordSubmission();
      setSubmitStatus('success');
      recordExploration('contact.message');
      setTimeout(() => {
        onClose();
        setFormData({ name: '', email: '', subject: '', message: '', honeypot: '' });
        setSubmitStatus('idle');
      }, 2500);
    } catch (error) {
      setSubmitStatus('error');

      let errorMsg = 'Failed to send message. ';

      if (error instanceof Error) {
        if (error.message.includes('reCAPTCHA')) {
          errorMsg += 'reCAPTCHA verification failed. ';
        } else if (error.message.includes('403') || error.message.includes('Forbidden')) {
          errorMsg += 'Service configuration error. ';
        } else if (error.message.includes('Invalid')) {
          errorMsg += 'Invalid configuration. ';
        } else {
          errorMsg += `${error.message} `;
        }
      }

      errorMsg += 'Please contact me directly at viniwell2807@gmail.com';
      setErrorMessage(errorMsg);
      setTimeout(() => {
        setSubmitStatus('idle');
        setErrorMessage('');
      }, 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.dialog
            ref={dialogRef}
            data-exploration-blocking
            aria-labelledby={titleId}
            onCancel={event => { event.preventDefault(); onClose(); }}
            onClick={event => {
              if (event.target !== event.currentTarget) return;
              const box = event.currentTarget.getBoundingClientRect();
              if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose();
            }}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 20 }}
            transition={reduceMotion ? { duration: 0 } : { type: 'spring', damping: 20, stiffness: 300 }}
            className="fixed left-1/2 top-1/2 z-50 m-0 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto border-0 bg-transparent p-0 backdrop:bg-black/60 backdrop:backdrop-blur-sm"
          >
            <div className={`relative overflow-hidden rounded-2xl border backdrop-blur-xl ${shellClass}`}>
              <div className={`flex items-center justify-between border-b px-6 py-4 ${headerBorderClass}`}>
                <div className="flex items-center gap-2">
                  <Mail className="h-5 w-5 text-[#0070f3]" />
                  <h3 id={titleId} className="text-lg font-semibold">{copy.contact.quickTitle}</h3>
                </div>
                <button type="button" aria-label={copy.contact.cancel} onClick={onClose} className={closeButtonClass}>
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} onFocusCapture={prepareCaptcha} onPointerDownCapture={prepareCaptcha} className="space-y-4 p-6">
                {submitStatus === 'error' ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center justify-center py-8 text-center"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', damping: 10, stiffness: 200 }}
                      className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-500/20"
                    >
                      <AlertCircle className="h-8 w-8 text-red-400" />
                    </motion.div>
                    <h4 className={statusTitleClass}>{copy.contact.errorTitle}</h4>
                    <p className={statusBodyClass}>{errorMessage}</p>
                  </motion.div>
                ) : submitStatus === 'success' ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center justify-center py-8 text-center"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', damping: 10, stiffness: 200 }}
                      className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20"
                    >
                      <Send className="h-8 w-8 text-emerald-400" />
                    </motion.div>
                    <h4 className={statusTitleClass}>{copy.contact.successTitle}</h4>
                    <p className={statusBodyClass}>{copy.contact.successBody}</p>
                  </motion.div>
                ) : (
                  <>
                    <div>
                      <label htmlFor={`${titleId}-name`} className={`mb-2 flex items-center gap-2 text-sm font-medium ${labelClass}`}>
                        <User className="h-4 w-4" />
                        {copy.contact.fullName}
                      </label>
                      <input
                        type="text"
                        name="name"
                        id={`${titleId}-name`}
                        autoComplete="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        placeholder={copy.contact.namePlaceholder}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor={`${titleId}-email`} className={`mb-2 flex items-center gap-2 text-sm font-medium ${labelClass}`}>
                        <Mail className="h-4 w-4" />
                        {copy.contact.email}
                      </label>
                      <input
                        type="email"
                        name="email"
                        id={`${titleId}-email`}
                        autoComplete="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        placeholder={copy.contact.emailPlaceholder}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor={`${titleId}-subject`} className={`mb-2 flex items-center gap-2 text-sm font-medium ${labelClass}`}>
                        <FileText className="h-4 w-4" />
                        {copy.contact.subject}
                      </label>
                      <input
                        type="text"
                        name="subject"
                        id={`${titleId}-subject`}
                        value={formData.subject}
                        onChange={handleChange}
                        required
                        placeholder={copy.contact.subjectPlaceholder}
                        className={inputClass}
                      />
                    </div>

                    <input
                      type="text"
                      name="honeypot"
                      value={formData.honeypot}
                      onChange={handleChange}
                      tabIndex={-1}
                      autoComplete="off"
                      style={{
                        position: 'absolute',
                        left: '-9999px',
                        width: '1px',
                        height: '1px',
                        opacity: 0,
                      }}
                      aria-hidden="true"
                    />

                    <div>
                      <label htmlFor={`${titleId}-message`} className={`mb-2 flex items-center gap-2 text-sm font-medium ${labelClass}`}>
                        <MessageSquare className="h-4 w-4" />
                        {copy.contact.message}
                      </label>
                      <textarea
                        name="message"
                        id={`${titleId}-message`}
                        value={formData.message}
                        onChange={handleChange}
                        required
                        rows={4}
                        placeholder={copy.contact.messagePlaceholder}
                        className={`${inputClass} resize-none`}
                      />
                    </div>

                    <div className="flex gap-3 pt-2">
                      <motion.button
                        type="button"
                        onClick={onClose}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={cancelButtonClass}
                      >
                        {copy.contact.cancel}
                      </motion.button>
                      <motion.button
                        type="submit"
                        disabled={isSubmitting}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0070f3] px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#0060d3] disabled:cursor-not-allowed disabled:opacity-50 hover:shadow-[0_0_30px_rgba(0,112,243,0.3)]"
                      >
                        {isSubmitting ? (
                          <>
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                              className="h-4 w-4 rounded-full border-2 border-white border-t-transparent"
                            />
                            {copy.contact.sending}
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4" />
                            {copy.contact.send}
                          </>
                        )}
                      </motion.button>
                    </div>
                  </>
                )}
              </form>
            </div>
          </motion.dialog>
        </>
      )}
    </AnimatePresence>
  );
}
