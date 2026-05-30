import type { ReactNode } from 'react';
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

function BackgroundSummaryCard({
  title,
  subtitle,
  badge,
  itemCount,
}: {
  title: string;
  subtitle: string;
  badge: ReactNode;
  itemCount: number;
}) {
  return (
    <div className="rounded-[24px] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm">
      <div className="mb-4 flex items-start justify-between gap-3 border-b border-white/8 pb-4">
        <div>
          <h3 className="text-xl font-semibold text-white">{title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-gray-500 md:text-sm">{subtitle}</p>
        </div>
        {badge}
      </div>

      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-white/45">Items</p>
          <p className="mt-2 text-3xl font-semibold text-white">{itemCount}</p>
        </div>
        <p className="max-w-[14rem] text-right text-xs leading-relaxed text-gray-400">
          Detailed entry cards land next, now that the data and component structure are in place.
        </p>
      </div>
    </div>
  );
}

export function ExperienceEducation() {
  return (
    <div className="relative overflow-hidden rounded-[30px] border border-white/10 bg-gradient-to-br from-white/[0.07] via-white/[0.035] to-transparent p-5 backdrop-blur-xl md:p-6 lg:p-7">
      <div className="max-w-2xl">
        <span className="inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.28em] text-white/60">
          Background
        </span>
        <h2 className="mt-4 text-3xl font-bold text-white md:text-4xl">Experience & Education</h2>
        <p className="mt-3 text-sm leading-relaxed text-gray-400 md:text-base">
          Structured into two tracks so the section can evolve without losing density.
        </p>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <BackgroundSummaryCard
          title="Experience"
          subtitle="Product, backend, and infrastructure work across internships and startup execution."
          badge={
            <SectionBadge
              label="Experience"
              icon={BriefcaseBusiness}
              accentClass="border-sky-400/25 bg-sky-400/10 text-sky-300"
            />
          }
          itemCount={experienceItems.length}
        />

        <BackgroundSummaryCard
          title="Education"
          subtitle="Formal training with a strong math, physics, and software engineering base."
          badge={
            <SectionBadge
              label="Education"
              icon={GraduationCap}
              accentClass="border-violet-400/25 bg-violet-400/10 text-violet-300"
            />
          }
          itemCount={educationItems.length}
        />
      </div>
    </div>
  );
}
