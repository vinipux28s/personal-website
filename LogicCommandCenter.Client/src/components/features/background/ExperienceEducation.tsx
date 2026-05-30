import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { BriefcaseBusiness, GraduationCap } from 'lucide-react';

type BackgroundItem = {
  date: string;
  title: string;
  organization: string;
  description: string;
};

const experienceItems: BackgroundItem[] = [
  {
    date: 'Dec 2025 - June 2026',
    title: 'Software Engineering Intern',
    organization: 'Technologica',
    description:
      'Part of the VSCPI educational course. Built backend services utilizing ASP.NET and Java Spring Boot.',
  },
  {
    date: 'Oct 2025 - May 2026',
    title: 'Co-founder',
    organization: 'Vectant (formerly Synthi)',
    description:
      'Spearheaded the development of scalable AI-native infrastructure and collaborative IDE environments.',
  },
  {
    date: 'Dec 2024 - July 2025',
    title: 'Software Engineering Intern',
    organization: 'Technologica',
    description:
      'Part of the VSCPI educational course. Gained foundational low-level programming experience working with C++.',
  },
];

const educationItems: BackgroundItem[] = [
  {
    date: 'Expected 2027',
    title: 'Vocational School of Computer Programming and Innovation (VSCPI)',
    organization: 'Burgas',
    description:
      'Honing advanced software development, modern architectures, and full-stack engineering.',
  },
  {
    date: 'Graduated May 2026',
    title:
      '\u0425\u0424\u041c\u041d\u041b \u211627 (Kharkiv Physics and Mathematics Lyceum No. 27)',
    organization: 'Kharkiv',
    description:
      'Developed a rigorous foundation in advanced mathematics and physics, building the analytical and complex problem-solving skills required for high-level software architecture.',
  },
];

function SectionBadge({
  label,
  icon: Icon,
  accentClass,
}: {
  label: string;
  icon: typeof BriefcaseBusiness;
  accentClass: string;
}) {
  return (
    <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] ${accentClass}`}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </div>
  );
}

function BackgroundColumn({
  title,
  subtitle,
  items,
  badge,
  accentGlowClass,
}: {
  title: string;
  subtitle: string;
  items: BackgroundItem[];
  badge: ReactNode;
  accentGlowClass: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm md:p-5">
      <div className={`pointer-events-none absolute inset-x-0 top-0 h-24 opacity-80 blur-3xl ${accentGlowClass}`} />

      <div className="relative mb-4 flex items-start justify-between gap-3 border-b border-white/8 pb-4">
        <div>
          <h3 className="text-xl font-semibold text-white">{title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-gray-500 md:text-sm">{subtitle}</p>
        </div>
        {badge}
      </div>

      <div className="relative space-y-3">
        {items.map((item, index) => (
          <motion.article
            key={`${item.date}-${item.title}`}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: index * 0.04 }}
            className="rounded-2xl border border-white/8 bg-black/20 px-4 py-3.5 transition-colors duration-300 hover:border-white/15 hover:bg-white/[0.045]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/45">
                {item.date}
              </span>
              <span className="text-[11px] text-gray-500">{item.organization}</span>
            </div>

            <h4 className="mt-2 text-sm font-semibold leading-snug text-white md:text-[15px]">
              {item.title}
              <span className="text-white/55"> @ </span>
              <span className="text-white">{item.organization}</span>
            </h4>

            <p className="mt-2 text-xs leading-relaxed text-gray-400 md:text-[13px]">
              {item.description}
            </p>
          </motion.article>
        ))}
      </div>
    </div>
  );
}

export function ExperienceEducation() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-[30px] border border-white/10 bg-gradient-to-br from-white/[0.07] via-white/[0.035] to-transparent p-5 backdrop-blur-xl md:p-6 lg:p-7"
    >
      <div className="absolute -left-24 top-8 h-48 w-48 rounded-full bg-violet-500/12 blur-3xl" />
      <div className="absolute -right-16 bottom-4 h-48 w-48 rounded-full bg-sky-500/10 blur-3xl" />

      <div className="relative mb-5 flex flex-col gap-4 border-b border-white/8 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
            <span className="h-2 w-2 rounded-full bg-violet-400 shadow-[0_0_14px_rgba(167,139,250,0.7)]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.28em] text-white/60">
              Background
            </span>
          </div>
          <h2 className="text-3xl font-bold text-white md:text-4xl">Experience & Education</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-400 md:text-base">
            The condensed version works best here: two compact tracks inside one bento surface, so the full background stays visible in a single snap.
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-2xl border border-white/10 bg-black/20 px-4 py-2.5 text-xs text-white/60">
          <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.6)]" />
          One-screen overview
        </div>
      </div>

      <div className="relative grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <BackgroundColumn
          title="Experience"
          subtitle="Product, backend, and infrastructure work across internships and startup execution."
          items={experienceItems}
          badge={
            <SectionBadge
              label="Experience"
              icon={BriefcaseBusiness}
              accentClass="border-sky-400/25 bg-sky-400/10 text-sky-300"
            />
          }
          accentGlowClass="bg-sky-500/10"
        />

        <BackgroundColumn
          title="Education"
          subtitle="Formal training with a strong math, physics, and software engineering base."
          items={educationItems}
          badge={
            <SectionBadge
              label="Education"
              icon={GraduationCap}
              accentClass="border-violet-400/25 bg-violet-400/10 text-violet-300"
            />
          }
          accentGlowClass="bg-violet-500/10"
        />
      </div>
    </motion.div>
  );
}
