import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { BriefcaseBusiness, GraduationCap } from 'lucide-react';
import { useSiteLocale } from '../../../i18n/locale-context';
import { getBackgroundItems } from '../../../i18n/localized-data';
import { useThemeMode } from '../../../hooks/useThemeMode';

type BackgroundItem = {
  date: string;
  title: string;
  organization: string;
  description: string;
};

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
  isLightTheme,
}: {
  title: string;
  subtitle: string;
  items: BackgroundItem[];
  badge: ReactNode;
  accentGlowClass: string;
  isLightTheme: boolean;
}) {
  const shellClass = isLightTheme
    ? 'border-slate-200/80 bg-white/80 shadow-[0_18px_54px_rgba(15,23,42,0.06)]'
    : 'border-white/10 bg-white/[0.04]';
  const headerBorderClass = isLightTheme ? 'border-slate-200/70' : 'border-white/8';
  const titleClass = isLightTheme ? 'text-slate-950' : 'text-white';
  const subtitleClass = isLightTheme ? 'text-slate-600' : 'text-gray-500';
  const itemShellClass = isLightTheme
    ? 'border-slate-200/80 bg-slate-50/80 hover:border-slate-300 hover:bg-white'
    : 'border-white/8 bg-black/20 hover:border-white/15 hover:bg-white/[0.045]';
  const dateClass = isLightTheme ? 'text-slate-500' : 'text-white/45';
  const orgClass = isLightTheme ? 'text-slate-500' : 'text-gray-500';
  const itemTitleClass = isLightTheme ? 'text-slate-900' : 'text-white';
  const itemTitleMutedClass = isLightTheme ? 'text-slate-500' : 'text-white/55';
  const descriptionClass = isLightTheme ? 'text-slate-600' : 'text-gray-400';

  return (
    <div className={`relative overflow-hidden rounded-[22px] border p-3.5 backdrop-blur-sm md:p-4 ${shellClass}`}>
      <div className={`pointer-events-none absolute inset-x-0 top-0 h-20 opacity-80 blur-3xl ${accentGlowClass}`} />

      <div className={`relative mb-3 flex items-start justify-between gap-3 border-b pb-3 ${headerBorderClass}`}>
        <div>
          <h3 className={`text-lg font-semibold md:text-[19px] ${titleClass}`}>{title}</h3>
          <p className={`mt-1 text-[11px] leading-relaxed md:text-xs ${subtitleClass}`}>{subtitle}</p>
        </div>
        {badge}
      </div>

      <div className="relative space-y-2.5">
        {items.map((item, index) => (
          <motion.article
            key={`${item.date}-${item.title}`}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: index * 0.04 }}
            className={`rounded-[18px] border px-3 py-2.5 transition-colors duration-300 ${itemShellClass}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[9px] font-semibold uppercase tracking-[0.2em] ${dateClass}`}>
                {item.date}
              </span>
              <span className={`text-[10px] ${orgClass}`}>{item.organization}</span>
            </div>

            <h4 className={`mt-1.5 text-[13px] font-semibold leading-snug md:text-sm ${itemTitleClass}`}>
              {item.title}
              <span className={itemTitleMutedClass}> @ </span>
              <span className={itemTitleClass}>{item.organization}</span>
            </h4>

            <p className={`mt-1.5 text-[11px] leading-relaxed md:text-xs ${descriptionClass}`}>
              {item.description}
            </p>
          </motion.article>
        ))}
      </div>
    </div>
  );
}

export function ExperienceEducation() {
  const { locale, copy } = useSiteLocale();
  const { isLightTheme } = useThemeMode();
  const { experience, education } = getBackgroundItems(locale);

  const shellClass = isLightTheme
    ? 'border-slate-200/80 bg-gradient-to-br from-white/95 via-slate-50/80 to-white/70 shadow-[0_24px_70px_rgba(15,23,42,0.08)]'
    : 'border-white/10 bg-gradient-to-br from-white/[0.07] via-white/[0.035] to-transparent';
  const headerBorderClass = isLightTheme ? 'border-slate-200/70' : 'border-white/8';
  const badgeShellClass = isLightTheme
    ? 'border-slate-200/80 bg-white/80'
    : 'border-white/10 bg-white/5';
  const badgeTextClass = isLightTheme ? 'text-slate-600' : 'text-white/60';
  const titleClass = isLightTheme ? 'text-slate-950' : 'text-white';
  const experienceBadgeClass = isLightTheme
    ? 'border-sky-400/40 bg-sky-400/15 text-sky-700'
    : 'border-sky-400/25 bg-sky-400/10 text-sky-200';
  const educationBadgeClass = isLightTheme
    ? 'border-violet-400/40 bg-violet-400/15 text-violet-700'
    : 'border-violet-400/25 bg-violet-400/10 text-violet-200';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5 }}
      className={`relative overflow-hidden rounded-[28px] border p-4 backdrop-blur-xl md:p-5 lg:p-6 ${shellClass}`}
    >
      <div className="absolute -left-24 top-8 h-40 w-40 rounded-full bg-violet-500/12 blur-3xl" />
      <div className="absolute -right-16 bottom-4 h-40 w-40 rounded-full bg-sky-500/10 blur-3xl" />

      <div className={`relative mb-4 flex flex-col gap-3 border-b pb-4 lg:flex-row lg:items-end lg:justify-between ${headerBorderClass}`}>
        <div className="max-w-2xl">
          <div className={`mb-2 inline-flex items-center gap-2 rounded-full border px-3 py-1 ${badgeShellClass}`}>
            <span className="h-2 w-2 rounded-full bg-violet-400 shadow-[0_0_14px_rgba(167,139,250,0.7)]" />
            <span className={`text-[11px] font-semibold uppercase tracking-[0.28em] ${badgeTextClass}`}>
              {copy.background.badge}
            </span>
          </div>
          <h2 className={`text-2xl font-bold md:text-3xl ${titleClass}`}>{copy.background.title}</h2>
        </div>
      </div>

      <div className="relative grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
        <BackgroundColumn
          title={copy.background.experienceTitle}
          subtitle={copy.background.experienceSubtitle}
          items={experience}
          accentGlowClass="bg-sky-500/20"
          isLightTheme={isLightTheme}
          badge={
            <SectionBadge
              label={copy.background.experienceBadge}
              icon={BriefcaseBusiness}
              accentClass={experienceBadgeClass}
            />
          }
        />

        <BackgroundColumn
          title={copy.background.educationTitle}
          subtitle={copy.background.educationSubtitle}
          items={education}
          accentGlowClass="bg-violet-500/20"
          isLightTheme={isLightTheme}
          badge={
            <SectionBadge
              label={copy.background.educationBadge}
              icon={GraduationCap}
              accentClass={educationBadgeClass}
            />
          }
        />
      </div>
    </motion.div>
  );
}
