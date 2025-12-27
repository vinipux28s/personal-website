import { motion } from 'motion/react';
import { Github, Linkedin, Mail, Code2, Layers } from 'lucide-react';
import { ParticleMesh } from './components/ParticleMesh';
import { MetadataStrip } from './components/MetadataStrip';
import { AchievementVault } from './components/AchievementVault';
import { ProjectCard } from './components/ProjectCard';
import { LogicStream } from './components/LogicStream';
import { SystemStatus } from './components/SystemStatus';

export default function App() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white overflow-x-hidden" style={{ fontFamily: 'Inter, Geist, -apple-system, BlinkMacSystemFont, sans-serif' }}>
      {/* System Status Sidebar */}
      <SystemStatus />

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden border-b border-white/5">
        <ParticleMesh />
        
        <div className="relative z-10 container mx-auto px-6 max-w-7xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            {/* Status Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#0070f3]/30 bg-[#0070f3]/10 px-4 py-2 mb-8 backdrop-blur-sm"
            >
              <div className="h-2 w-2 rounded-full bg-[#0070f3]" />
              <span className="text-sm text-[#0070f3]">National Physics Olympiad Medalist</span>
            </motion.div>

            {/* Main Heading */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mb-6 bg-gradient-to-br from-white via-white to-gray-400 bg-clip-text text-transparent"
              style={{ fontSize: '4.5rem', fontWeight: 600, lineHeight: 1.1, letterSpacing: '-0.02em' }}
            >
              Oleksandr Vinichenko
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="mb-4 text-gray-400"
              style={{ fontSize: '1.5rem', fontWeight: 500 }}
            >
              Engineering with Logic
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="mb-12 text-gray-500 max-w-2xl mx-auto"
              style={{ fontSize: '1.125rem', lineHeight: 1.7 }}
            >
              .NET & React Developer building scalable, AI-native infrastructure
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="flex items-center justify-center gap-4 flex-wrap"
            >
              <motion.a
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                href="#projects"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0070f3] px-8 py-3 transition-all hover:bg-[#0060d3] hover:shadow-[0_0_20px_rgba(0,112,243,0.4)]"
              >
                <Code2 className="h-5 w-5" />
                View Projects
              </motion.a>
              <motion.a
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                href="#contact"
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-8 py-3 backdrop-blur-sm transition-all hover:border-white/20 hover:bg-white/10"
              >
                <Mail className="h-5 w-5" />
                Get in Touch
              </motion.a>
            </motion.div>

            {/* Social Links */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="mt-12 flex items-center justify-center gap-6"
            >
              {[
                { icon: Github, href: '#' },
                { icon: Linkedin, href: '#' },
                { icon: Mail, href: '#' },
              ].map((social, index) => (
                <motion.a
                  key={index}
                  whileHover={{ scale: 1.1, y: -2 }}
                  href={social.href}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-gray-400 backdrop-blur-sm transition-all hover:border-[#0070f3]/50 hover:bg-[#0070f3]/10 hover:text-[#0070f3]"
                >
                  <social.icon className="h-5 w-5" />
                </motion.a>
              ))}
            </motion.div>
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <div className="h-12 w-6 rounded-full border border-white/20 p-1">
            <motion.div
              animate={{ y: [0, 16, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="h-2 w-2 mx-auto rounded-full bg-[#0070f3]"
            />
          </div>
        </motion.div>
      </section>

      {/* Metadata Strip Section */}
      <section className="relative py-20 border-b border-white/5">
        <div className="container mx-auto px-6 max-w-7xl">
          <MetadataStrip />
        </div>
      </section>

      {/* Projects Section */}
      <section id="projects" className="relative py-32 border-b border-white/5">
        <div className="container mx-auto px-6 max-w-7xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-16"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 mb-6 backdrop-blur-sm">
              <Layers className="h-4 w-4 text-[#0070f3]" />
              <span className="text-sm text-gray-400">The Archive</span>
            </div>
            <h2 className="mb-4 text-white" style={{ fontSize: '3rem', fontWeight: 600 }}>
              Featured Projects
            </h2>
            <p className="text-gray-500 max-w-2xl" style={{ fontSize: '1.125rem' }}>
              Building the future of collaborative development and AI-native infrastructure
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <ProjectCard
              title="Synthi"
              description="An AI-Native collaborative IDE featuring real-time code synchronization and cloud scalability metrics."
              features={[
                'Real-time collaborative editing',
                'AI-powered code suggestions',
                'Cloud infrastructure scaling',
                'Performance analytics dashboard',
              ]}
              icon="zap"
              metrics="99.9% uptime • 50ms latency"
            />
            <ProjectCard
              title="DotLink"
              description="Robust enterprise backend API built with Clean Architecture principles and .NET 8 for maximum performance."
              features={[
                'Clean Architecture pattern',
                'RESTful & GraphQL APIs',
                'Advanced caching strategies',
                'Comprehensive test coverage',
              ]}
              icon="database"
              metrics="10k+ requests/sec"
            />
            <ProjectCard
              title="The HiveMind"
              description="AI-powered roadmap generator leveraging OpenAI APIs to create intelligent project planning solutions."
              features={[
                'OpenAI GPT-4 integration',
                'Automated task breakdown',
                'Smart dependency mapping',
                'Natural language processing',
              ]}
              icon="brain"
              metrics="95% accuracy rate"
            />
          </div>
        </div>
      </section>

      {/* Achievement Vault Section */}
      <section className="relative py-32 border-b border-white/5">
        <div className="container mx-auto px-6 max-w-7xl">
          <AchievementVault />
        </div>
      </section>

      {/* Logic Stream Section */}
      <section className="relative py-32 border-b border-white/5">
        <div className="container mx-auto px-6 max-w-7xl">
          <LogicStream />
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="border-t border-white/5 py-12">
        <div className="container mx-auto px-6 max-w-7xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#0070f3] to-[#00c3ff]" />
              <span className="text-white">Logic Command Center</span>
            </div>
            <p className="text-sm text-gray-500">
              © 2025 Oleksandr Vinichenko. Engineering with precision and logic.
            </p>
            <div className="flex items-center gap-4">
              {[Github, Linkedin, Mail].map((Icon, index) => (
                <a
                  key={index}
                  href="#"
                  className="text-gray-500 transition-colors hover:text-[#0070f3]"
                >
                  <Icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}