import { motion, AnimatePresence } from 'motion/react';
import { X, Mail, Linkedin, Gitlab, MessageSquare, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { useLiquidGlassRef } from '../../../hooks/useLiquidGlass';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const contactOptions = [
  {
    icon: Mail,
    label: 'Email',
    value: 'viniwell2807@gmail.com',
    href: 'mailto:viniwell2807@gmail.com',
    color: '#EA4335',
    description: 'Best for detailed inquiries',
  },
  {
    icon: Linkedin,
    label: 'LinkedIn',
    value: 'linkedin.com/in/oleksandr-vinichenko-vinipux28',
    href: 'https://www.linkedin.com/in/oleksandr-vinichenko-vinipux28/',
    color: '#0A66C2',
    description: 'Professional networking',
  },
  {
    icon: Gitlab,
    label: 'GitLab',
    value: 'gitlab.com/vinipux28',
    href: 'https://gitlab.com/vinipux28',
    color: '#6e5494',
    description: 'Check out my code',
  },
  {
    icon: MessageSquare,
    label: 'Telegram',
    value: '@oleksandr_v',
    href: 'https://t.me/oleksandr_v',
    color: '#0088CC',
    description: 'Quick messages',
  },
];

export function ContactModal({ isOpen, onClose }: ContactModalProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const modalGlassRef = useLiquidGlassRef<HTMLDivElement>({
    material: 'regular',
    refraction: 18,
    dispersion: 0.08,
    blur: 1,
    interactive: false,
  }, isOpen);

  const handleCopy = async (value: string, index: number) => {
    await navigator.clipboard.writeText(value);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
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
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md"
          >
            <div ref={modalGlassRef} className="liquid-glass-modal rounded-3xl border overflow-hidden">
              {/* Header */}
              <div className="relative p-6 pb-4">
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-[#0070f3]/20 rounded-full blur-3xl" />
                <div className="relative">
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-2xl font-semibold text-white">Get in Touch</h2>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={onClose}
                      className="liquid-glass-pill flex h-9 w-9 items-center justify-center rounded-full"
                    >
                      <X className="h-4 w-4" />
                    </motion.button>
                  </div>
                  <p className="text-gray-400 text-sm">Choose your preferred way to connect</p>
                </div>
              </div>

              {/* Contact Options */}
              <div className="p-6 pt-2 space-y-3">
                {contactOptions.map((option, index) => (
                  <motion.div
                    key={option.label}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="group"
                  >
                    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 hover:bg-white/[0.05] hover:border-white/20 transition-all">
                      {/* Icon */}
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                        style={{ 
                          backgroundColor: `${option.color}15`,
                          border: `1px solid ${option.color}30`
                        }}
                      >
                        <option.icon className="h-5 w-5" style={{ color: option.color }} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-medium">{option.label}</p>
                        <p className="text-xs text-gray-500 truncate">{option.description}</p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleCopy(option.value, index)}
                          className="liquid-glass-pill flex h-9 w-9 items-center justify-center rounded-full"
                          title="Copy"
                        >
                          {copiedIndex === index ? (
                            <Check className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </motion.button>
                        <motion.a
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          href={option.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex h-9 items-center gap-2 rounded-lg px-4 font-medium text-sm transition-all"
                          style={{ 
                            backgroundColor: `${option.color}20`,
                            color: option.color,
                          }}
                        >
                          Open
                        </motion.a>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Footer */}
              <div className="p-6 pt-2 border-t border-white/5">
                <p className="text-center text-xs text-gray-500">
                  Response time: Usually within 24 hours
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
