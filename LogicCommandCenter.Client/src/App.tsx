import { motion } from 'motion/react';
import { Github, Linkedin, Mail, Code2, Layers, Sparkles, ExternalLink } from 'lucide-react';
import { Toaster } from 'sonner';
import { useState } from 'react';
import { ParticleMesh } from './components/ParticleMesh';
import { AchievementVault } from './components/AchievementVault';
import { ProjectsSection } from './components/ProjectSlider';
import { LogicStream } from './components/LogicStream';
import { SystemStatus } from './components/SystemStatus';
import { InteractiveMap } from './components/InteractiveMap';
import { ContactModal } from './components/ContactModal';

// Tech stack icons as simple components
const techStack = [
  { name: '.NET', icon: '⚡', color: '#512BD4' },
  { name: 'React', icon: '⚛️', color: '#61DAFB' },
  { name: 'TypeScript', icon: '📘', color: '#3178C6' },
  { name: 'PostgreSQL', icon: '🐘', color: '#336791' },
  { name: 'Docker', icon: '🐳', color: '#2496ED' },
  { name: 'Azure', icon: '☁️', color: '#0078D4' },
];

export default function App() {
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white overflow-x-hidden" style={{ fontFamily: 'Inter, Geist, -apple-system, BlinkMacSystemFont, sans-serif' }}>
      {/* Contact Modal */}
      <ContactModal isOpen={isContactModalOpen} onClose={() => setIsContactModalOpen(false)} />
      
      {/* Toast notifications - always visible regardless of panel state */}
      <Toaster 
        position="bottom-right" 
        theme="dark"
        toastOptions={{
          unstyled: true,
          classNames: {
            toast: 'toast-custom',
            title: 'toast-title',
            description: 'toast-description',
            actionButton: 'toast-action',
          },
        }}
      />
      
      {/* System Status Sidebar */}
      <SystemStatus />

      {/* Hero Section - Bento Grid Style */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden border-b border-white/5">
        <ParticleMesh />
        
        <div className="relative z-10 container mx-auto px-6 max-w-6xl py-20">
          {/* Main Bento Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            
            {/* Main Hero Card - Spans 8 columns */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-8 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.07] to-white/[0.02] p-8 backdrop-blur-xl relative overflow-hidden"
            >
              {/* Decorative gradient blob */}
              <div className="absolute -top-24 -right-24 w-64 h-64 bg-[#0070f3]/20 rounded-full blur-3xl" />
              
              <div className="relative">
                {/* Greeting with wave emoji */}
                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-4xl md:text-5xl lg:text-6xl font-semibold mb-4 leading-tight"
                >
                  Hey, I'm Oleksandr{' '}
                  <motion.span
                    animate={{ rotate: [0, 14, -8, 14, -4, 10, 0] }}
                    transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 1 }}
                    className="inline-block origin-bottom-right"
                  >
                    👋
                  </motion.span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-lg md:text-xl text-gray-400 mb-6 max-w-xl leading-relaxed"
                >
                  I'm a creative software developer specializing in{' '}
                  <span className="text-[#0070f3] font-medium">.NET</span> and{' '}
                  <span className="text-[#61DAFB] font-medium">React</span>, 
                  building scalable AI-native infrastructure with great attention to detail.
                </motion.p>

                {/* CTA Buttons */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="flex flex-wrap gap-3"
                >
                  <motion.a
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    href="#projects"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0070f3] px-6 py-3 font-medium transition-all hover:bg-[#0060d3] hover:shadow-[0_0_30px_rgba(0,112,243,0.3)]"
                  >
                    <Code2 className="h-4 w-4" />
                    View Projects
                  </motion.a>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setIsContactModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3 font-medium backdrop-blur-sm transition-all hover:border-white/30 hover:bg-white/10"
                  >
                    <Mail className="h-4 w-4" />
                    Get in Touch
                  </motion.button>
                </motion.div>
              </div>
            </motion.div>

            {/* Available for Work Card - Spans 4 columns */}
            <motion.a
              href="mailto:oleksandr.vinichenko@example.com"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              whileHover={{ scale: 1.02, y: -2 }}
              className="lg:col-span-4 rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 p-6 backdrop-blur-xl cursor-pointer group relative overflow-hidden"
            >
              <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-emerald-500/20 rounded-full blur-2xl group-hover:bg-emerald-500/30 transition-colors" />
              
              <div className="relative">
                <div className="flex items-center gap-2 mb-3">
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="h-3 w-3 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.5)]"
                  />
                  <span className="text-emerald-400 text-sm font-medium">Available for work</span>
                </div>
                <p className="text-2xl font-semibold text-white mb-2">Let's build something great</p>
                <div className="flex items-center gap-1 text-emerald-400/80 text-sm group-hover:text-emerald-300 transition-colors">
                  <span>Reach out</span>
                  <ExternalLink className="h-3 w-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
              </div>
            </motion.a>

            {/* Profile Picture Card - Spans 4 columns */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="lg:col-span-4 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.05] to-transparent p-4 backdrop-blur-xl relative overflow-hidden"
            >
              <div className="absolute -top-16 -left-16 w-32 h-32 bg-[#0070f3]/10 rounded-full blur-2xl" />
              <div className="relative aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-[#0070f3]/20 to-purple-500/20">
                {/* Profile Image */}
                <img
                  src="/profile.jpg"
                  alt="Oleksandr Vinichenko"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // Fallback to initials if image not found
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                  }}
                />
                {/* Fallback with initials */}
                <div className="hidden absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#0070f3] to-purple-500">
                  <span className="text-5xl font-bold text-white/90">OV</span>
                </div>
                {/* Subtle overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f]/60 via-transparent to-transparent" />
              </div>
            </motion.div>

            {/* Interactive Map Card - Spans 8 columns */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="lg:col-span-8 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.05] to-transparent backdrop-blur-xl overflow-hidden"
            >
              <InteractiveMap />
            </motion.div>

            {/* Tech Stack Card - Spans 8 columns */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="lg:col-span-8 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.05] to-transparent p-6 backdrop-blur-xl"
            >
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="h-4 w-4 text-[#0070f3]" />
                <span className="text-sm text-gray-400">Tech Stack</span>
              </div>
              <div className="flex flex-wrap gap-3">
                {techStack.map((tech, index) => (
                  <motion.div
                    key={tech.name}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4 + index * 0.05 }}
                    whileHover={{ scale: 1.05, y: -2 }}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 backdrop-blur-sm hover:border-white/20 hover:bg-white/10 transition-all cursor-default"
                  >
                    <span className="text-lg">{tech.icon}</span>
                    <span className="text-sm font-medium text-white">{tech.name}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Social Links Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="lg:col-span-4 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.05] to-transparent p-6 backdrop-blur-xl"
            >
              <p className="text-sm text-gray-400 mb-4">Connect with me</p>
              <div className="flex gap-3">
                {[
                  { icon: Github, href: 'https://github.com/vinipux28', label: 'GitHub' },
                  { icon: Linkedin, href: '#', label: 'LinkedIn' },
                  { icon: Mail, href: 'mailto:oleksandr.vinichenko@example.com', label: 'Email' },
                ].map((social, index) => (
                  <motion.a
                    key={social.label}
                    whileHover={{ scale: 1.1, y: -2 }}
                    href={social.href}
                    className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-gray-400 backdrop-blur-sm transition-all hover:border-[#0070f3]/50 hover:bg-[#0070f3]/10 hover:text-[#0070f3]"
                    title={social.label}
                  >
                    <social.icon className="h-5 w-5" />
                  </motion.a>
                ))}
              </div>
            </motion.div>

            {/* Physics Olympiad Badge Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="lg:col-span-4 rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-amber-500/5 p-6 backdrop-blur-xl relative overflow-hidden"
            >
              <div className="absolute -top-8 -right-8 w-24 h-24 bg-amber-500/20 rounded-full blur-2xl" />
              <div className="relative">
                <div className="text-3xl mb-2">🏅</div>
                <p className="text-amber-400 text-sm font-medium mb-1">National Physics Olympiad</p>
                <p className="text-white font-semibold">Medalist</p>
              </div>
            </motion.div>

            {/* Co-founder Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="lg:col-span-4 rounded-3xl border border-purple-500/30 bg-gradient-to-br from-purple-500/10 to-purple-500/5 p-6 backdrop-blur-xl relative overflow-hidden"
            >
              <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-purple-500/20 rounded-full blur-2xl" />
              <div className="relative">
                <div className="text-3xl mb-2">🚀</div>
                <p className="text-purple-400 text-sm font-medium mb-1">Currently</p>
                <p className="text-white font-semibold">Co-founder @ Synthi</p>
              </div>
            </motion.div>

          </div>

          {/* Scroll Indicator */}
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="flex justify-center mt-16"
          >
            <div className="h-12 w-6 rounded-full border border-white/20 p-1">
              <motion.div
                animate={{ y: [0, 16, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="h-2 w-2 mx-auto rounded-full bg-[#0070f3]"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Projects Section */}
      <section id="projects" className="relative py-32 border-b border-white/5">
        <div className="container mx-auto px-6 max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-16"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 mb-6 backdrop-blur-sm">
              <Layers className="h-4 w-4 text-[#0070f3]" />
              <span className="text-sm text-gray-400">Recent Projects</span>
            </div>
            <h2 className="mb-4 text-white text-3xl md:text-4xl font-semibold">
              Featured Work
            </h2>
            <p className="text-gray-500 max-w-2xl text-lg">
              Building the future of collaborative development and AI-native infrastructure
            </p>
          </motion.div>

          <ProjectsSection />
        </div>
      </section>

      {/* Achievement Vault Section */}
      <section className="relative py-32 border-b border-white/5">
        <div className="container mx-auto px-6 max-w-6xl">
          <AchievementVault />
        </div>
      </section>

      {/* Logic Stream Section */}
      <section className="relative py-32 border-b border-white/5">
        <div className="container mx-auto px-6 max-w-6xl">
          <LogicStream />
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="border-t border-white/5 py-16">
        <div className="container mx-auto px-6 max-w-6xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#0070f3] to-[#00c3ff] flex items-center justify-center">
                <span className="text-white font-bold text-lg">O</span>
              </div>
              <div>
                <span className="text-white font-medium">Oleksandr Vinichenko</span>
                <p className="text-xs text-gray-500">Engineering with precision</p>
              </div>
            </div>
            <p className="text-sm text-gray-500 text-center">
              © {new Date().getFullYear()} All rights reserved.
            </p>
            <div className="flex items-center justify-end gap-4">
              {[
                { Icon: Github, href: 'https://github.com/vinipux28' },
                { Icon: Linkedin, href: '#' },
                { Icon: Mail, href: 'mailto:oleksandr.vinichenko@example.com' },
              ].map(({ Icon, href }, index) => (
                <motion.a
                  key={index}
                  whileHover={{ scale: 1.1, y: -2 }}
                  href={href}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-gray-500 transition-all hover:border-[#0070f3]/50 hover:bg-[#0070f3]/10 hover:text-[#0070f3]"
                >
                  <Icon className="h-5 w-5" />
                </motion.a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}