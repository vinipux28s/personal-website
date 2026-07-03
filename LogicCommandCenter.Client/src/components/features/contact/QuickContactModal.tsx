import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, User, FileText, MessageSquare, Send, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import emailjs from '@emailjs/browser';
import { canSubmit, recordSubmission } from '../../../utils/rateLimiter';
import { useSiteLocale } from '../../../i18n/locale-context';

interface QuickContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function QuickContactModal({ isOpen, onClose }: QuickContactModalProps) {
  const { copy } = useSiteLocale();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    honeypot: '', // Anti-spam honeypot field (hidden from users)
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  // Initialize EmailJS with public key
  useEffect(() => {
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
    if (publicKey && publicKey !== 'YOUR_PUBLIC_KEY') {
      emailjs.init(publicKey);
      console.log('EmailJS initialized successfully');
    } else {
      console.warn('EmailJS public key not configured. Check your .env file.');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Spam check: honeypot field should be empty
    if (formData.honeypot) {
      console.warn('Bot detected - honeypot filled');
      return;
    }
    
    // Rate limiting check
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
      // EmailJS configuration from environment variables
      const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
      const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
      const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

      // Validate configuration
      if (!serviceId || serviceId === 'YOUR_SERVICE_ID' || 
          !templateId || templateId === 'YOUR_TEMPLATE_ID' ||
          !publicKey || publicKey === 'YOUR_PUBLIC_KEY') {
        throw new Error('EmailJS not configured. Please restart dev server after setting up .env file.');
      }

      console.log('Sending email with:', { serviceId, templateId, publicKey: publicKey.substring(0, 5) + '...' });

      // Send email via EmailJS
      const response = await emailjs.send(
        serviceId,
        templateId,
        {
          from_name: formData.name,
          from_email: formData.email,
          subject: formData.subject,
          message: formData.message,
          to_name: 'Oleksandr Vinichenko',
        }
      );

      console.log('EmailJS response:', response);

      // Record successful submission for rate limiting
      recordSubmission();
      
      setSubmitStatus('success');
      setTimeout(() => {
        onClose();
        setFormData({ name: '', email: '', subject: '', message: '', honeypot: '' });
        setSubmitStatus('idle');
      }, 2500);
    } catch (error) {
      console.error('EmailJS Error Details:', error);
      console.error('Service ID:', import.meta.env.VITE_EMAILJS_SERVICE_ID);
      console.error('Template ID:', import.meta.env.VITE_EMAILJS_TEMPLATE_ID);
      console.error('Public Key:', import.meta.env.VITE_EMAILJS_PUBLIC_KEY);
      
      setSubmitStatus('error');
      
      // Provide more specific error message
      let errorMsg = 'Failed to send message. ';
      
      if (error instanceof Error) {
        if (error.message.includes('reCAPTCHA')) {
          errorMsg += 'reCAPTCHA verification failed. ';
        } else if (error.message.includes('403') || error.message.includes('Forbidden')) {
          errorMsg += 'Service configuration error. ';
        } else if (error.message.includes('Invalid')) {
          errorMsg += 'Invalid configuration. ';
        } else {
          errorMsg += error.message + ' ';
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
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-lg"
          >
            <div className="relative rounded-2xl border border-white/20 bg-[#0a0a0a]/95 backdrop-blur-xl shadow-2xl overflow-hidden">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <div className="flex items-center gap-2">
                  <Mail className="h-5 w-5 text-[#0070f3]" />
                  <h3 className="text-lg font-semibold">{copy.contact.quickTitle}</h3>
                </div>
                <button
                  onClick={onClose}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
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
                    <h4 className="text-lg font-semibold text-white mb-2">{copy.contact.errorTitle}</h4>
                    <p className="text-sm text-gray-400 max-w-sm">
                      {errorMessage}
                    </p>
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
                    <h4 className="text-lg font-semibold text-white mb-2">{copy.contact.successTitle}</h4>
                    <p className="text-sm text-gray-400">
                      {copy.contact.successBody}
                    </p>
                  </motion.div>
                ) : (
                  <>
                    <div>
                      <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                        <User className="h-4 w-4" />
                        {copy.contact.fullName}
                      </label>
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        placeholder={copy.contact.namePlaceholder}
                        className="w-full rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-gray-500 backdrop-blur-sm transition-all focus:border-[#0070f3]/50 focus:outline-none focus:ring-2 focus:ring-[#0070f3]/20"
                      />
                    </div>

                    <div>
                      <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                        <Mail className="h-4 w-4" />
                        {copy.contact.email}
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        placeholder={copy.contact.emailPlaceholder}
                        className="w-full rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-gray-500 backdrop-blur-sm transition-all focus:border-[#0070f3]/50 focus:outline-none focus:ring-2 focus:ring-[#0070f3]/20"
                      />
                    </div>

                    <div>
                      <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                        <FileText className="h-4 w-4" />
                        {copy.contact.subject}
                      </label>
                      <input
                        type="text"
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        required
                        placeholder={copy.contact.subjectPlaceholder}
                        className="w-full rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-gray-500 backdrop-blur-sm transition-all focus:border-[#0070f3]/50 focus:outline-none focus:ring-2 focus:ring-[#0070f3]/20"
                      />
                    </div>

                    {/* Honeypot field - hidden from real users, visible to bots */}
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
                      <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                        <MessageSquare className="h-4 w-4" />
                        {copy.contact.message}
                      </label>
                      <textarea
                        name="message"
                        value={formData.message}
                        onChange={handleChange}
                        required
                        rows={4}
                        placeholder={copy.contact.messagePlaceholder}
                        className="w-full rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-gray-500 backdrop-blur-sm transition-all focus:border-[#0070f3]/50 focus:outline-none focus:ring-2 focus:ring-[#0070f3]/20 resize-none"
                      />
                    </div>

                    <div className="flex gap-3 pt-2">
                      <motion.button
                        type="button"
                        onClick={onClose}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="flex-1 rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium backdrop-blur-sm transition-all hover:border-white/30 hover:bg-white/10"
                      >
                        {copy.contact.cancel}
                      </motion.button>
                      <motion.button
                        type="submit"
                        disabled={isSubmitting}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0070f3] px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#0060d3] disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-[0_0_30px_rgba(0,112,243,0.3)]"
                      >
                        {isSubmitting ? (
                          <>
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                              className="h-4 w-4 border-2 border-white border-t-transparent rounded-full"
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
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
