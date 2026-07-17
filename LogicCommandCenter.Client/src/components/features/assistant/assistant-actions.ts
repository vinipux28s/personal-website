import type { AssistantUiAction, AssistantUiActionType } from '../../../types/assistant';

const UI_ACTION_PATTERN =
  /\[UI_ACTION:\s*([a-z_]+)((?:,\s*[a-z_]+="(?:\\.|[^"\\])*")*)\s*,\s*label="((?:\\.|[^"\\])*)"\]/g;

const UI_ACTION_FIELD_PATTERN = /,\s*([a-z_]+)="((?:\\.|[^"\\])*)"/g;

const VALID_SECTION_TARGETS = new Set(['about', 'background', 'projects', 'achievements', 'contact']);

const VALID_PROJECT_TARGET_KEYS = new Set([
  'portfoliowebsite',
  'logiccommandcenter',
  'personalwebsite',
  'portfolio',
  'dotlink',
  'synthi',
  'synthiide',
  'vectant',
  'motion',
  'atomityfrontendchallenge',
  'atomity',
  'cloudcostallocation',
  'cloudcost',
  'hivemind',
  'hivemindconnectconquerthrive',
]);

const NAMED_PROJECTS = [
  { target: 'DotLink', aliases: ['dotlink', 'dot link', 'дотлинк', 'дот линк'] },
  { target: 'Portfolio Website', aliases: ['portfolio website', 'logic command center', 'personal website'] },
  { target: 'Synthi IDE / Vectant', aliases: ['synthi', 'synthi ide', 'vectant', 'синти'] },
  { target: 'Motion', aliases: ['motion', 'моушън', 'моушн'] },
  { target: 'Atomity Frontend Challenge', aliases: ['atomity', 'atomity frontend challenge'] },
  { target: 'HiveMind: Connect. Conquer. Thrive.', aliases: ['hivemind', 'hive mind'] },
] as const;

const BULGARIAN_LOCALE_MARKERS = [
  'разкаж',
  'повече',
  'какво',
  'кажи',
  'моля',
  'българ',
  'работил',
  'къде',
  'искам',
  'сайтът',
  'тъмен',
  'светъл',
];

const RUSSIAN_LOCALE_MARKERS = ['расскаж', 'больше', 'что', 'сейчас', 'работает', 'можете', 'карьер'];

type SiteLocale = NonNullable<AssistantUiAction['locale']>;

const LANGUAGE_SWITCH_LABELS: Record<SiteLocale, string> = {
  en: '🌐 Switch Website Layout to English',
  bg: '🌐 Switch Website Layout to Bulgarian',
  de: '🌐 Switch Website Layout to German',
  uk: '🌐 Switch Website Layout to Ukrainian',
  ru: '🌐 Switch Website Layout to Russian',
};

function normalizeProjectTarget(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function isKnownProjectTarget(target?: string): boolean {
  if (!target) {
    return false;
  }

  return VALID_PROJECT_TARGET_KEYS.has(normalizeProjectTarget(target));
}

const VALID_ACTION_TYPES = new Set<AssistantUiActionType>([
  'scroll_to_section',
  'scroll_to_project',
  'scroll_to_background',
  'scroll_to_vault',
  'open_contact_modal',
  'download_cv',
  'open_scheduler',
  'scroll_to_feedback',
  'open_metric_drawer',
  'switch_language',
  'set_theme',
]);

export interface ParsedAssistantContent {
  content: string;
  actions: AssistantUiAction[];
}

export function parseAssistantContent(rawContent: string): ParsedAssistantContent {
  const actions: AssistantUiAction[] = [];
  const content = rawContent
    .replace(UI_ACTION_PATTERN, (_match, type: string, fields: string, label: string) => {
      if (!isAssistantUiActionType(type)) {
        return '';
      }

      const parsedFields = parseActionFields(fields);
      if (type === 'scroll_to_section' && parsedFields.target && !VALID_SECTION_TARGETS.has(parsedFields.target)) {
        return '';
      }

      if (type === 'scroll_to_project' && !isKnownProjectTarget(parsedFields.target)) {
        return '';
      }

      actions.push({
        type,
        ...parsedFields,
        label: unescapeTokenValue(label),
      });

      return '';
    })
    .trim();

  return { content, actions };
}

export function inferMessageLocale(message: string): SiteLocale {
  const normalized = message.toLowerCase();

  if (/[\u0400-\u04FF]/.test(message)) {
    if (/[іїє]/i.test(message)) {
      return 'uk';
    }

    const bulgarianScore = BULGARIAN_LOCALE_MARKERS.filter((term) => normalized.includes(term)).length;
    const russianScore = RUSSIAN_LOCALE_MARKERS.filter((term) => normalized.includes(term)).length;

    if (bulgarianScore > russianScore || /[ъщ]/i.test(message)) {
      return 'bg';
    }

    if (russianScore > bulgarianScore || /[ыэё]/i.test(message)) {
      return 'ru';
    }

    if (/[ъюя]/i.test(message)) {
      return 'bg';
    }

    return 'bg';
  }

  if (
    /\b(bitte|über|uber|projekt|erzäh|erzahl|gern|mehr|deutsch|werdegang|berufserfahrung|erzähl)\b/.test(
      normalized,
    )
  ) {
    return 'de';
  }

  return 'en';
}

function detectNamedProject(message: string): string | null {
  const normalized = message.toLowerCase();

  for (const project of NAMED_PROJECTS) {
    if (project.aliases.some((alias) => normalized.includes(alias))) {
      return project.target;
    }
  }

  return null;
}

function containsAny(message: string, terms: string[]): boolean {
  const normalized = message.toLowerCase();
  return terms.some((term) => normalized.includes(term));
}

function hasSchedulerIntent(message: string): boolean {
  return (
    containsAny(message, ['schedule', 'scheduling', 'meeting', 'interview', 'calendar']) ||
    /\b(book|call)\b.{0,24}\b(chat|meeting|call)\b/.test(message.toLowerCase()) ||
    /\b15[\s-]?min(ute)?\s+(chat|call|meeting)\b/.test(message.toLowerCase())
  );
}

function hasMetricsIntent(message: string): boolean {
  return containsAny(message, [
    'live metrics',
    'coding streak',
    'recent workout',
    'recent workouts',
    'hevy',
    'notion task',
    'github activity',
    'current activity',
    'what is he working on',
    'working on right now',
  ]);
}

function hasThemeIntent(message: string): boolean {
  return containsAny(message, [
    'dark mode',
    'light mode',
    'theme',
    'brightness',
    'brighter',
    'dim',
    'eye strain',
    'night mode',
    'temen',
    'svetul',
    'dunkel',
    'heller',
    'тъмен',
    'светъл',
  ]);
}

function hasContactIntent(message: string): boolean {
  return containsAny(message, [
    'contact',
    'email',
    'hire',
    'hiring',
    'reach out',
    'work with',
    'client work',
    'opportunity',
  ]);
}

function hasFeedbackIntent(message: string): boolean {
  return containsAny(message, [
    'feedback',
    'bug',
    'glitch',
    'suggestion',
    'feature request',
    'broken',
    'chatbot',
  ]);
}

function hasCvIntent(message: string): boolean {
  return containsAny(message, ['resume', 'cv', 'curriculum vitae', 'lebenslauf']);
}

function hasExperienceIntent(message: string): boolean {
  return containsAny(message, [
    'work experience',
    'career history',
    'employment',
    'professional background',
    'berufserfahrung',
    'karriere',
    'werdegang',
  ]);
}

function hasAchievementIntent(message: string): boolean {
  return containsAny(message, [
    'award',
    'achievement',
    'certificate',
    'olympiad',
    'competition',
    'vault',
  ]);
}

function hasAboutIntent(message: string): boolean {
  return containsAny(message, ['profile', 'skills', 'tech stack', 'about oleksandr', 'bio']);
}

function hasProjectsGeneralIntent(message: string): boolean {
  return containsAny(message, ['projects', 'portfolio', 'showcase', 'projekte', 'projekt', 'проект', 'проекти']);
}

function buildProjectQuestionActions(
  projectTarget: string,
  messageLocale: SiteLocale,
  layoutLocale: SiteLocale,
): AssistantUiAction[] {
  const actions: AssistantUiAction[] = [
    { type: 'scroll_to_project', target: projectTarget, label: `🔍 Open ${projectTarget}` },
    { type: 'scroll_to_section', target: 'projects', label: '🚀 Browse Projects' },
    { type: 'download_cv', label: '📥 Download Verified CV (PDF)' },
  ];

  if (messageLocale !== layoutLocale) {
    actions.push({
      type: 'switch_language',
      locale: messageLocale,
      label: LANGUAGE_SWITCH_LABELS[messageLocale],
    });
  }

  return actions;
}

function hasExplicitLanguageIntent(message: string): boolean {
  return containsAny(message, [
    'switch to english',
    'switch to german',
    'switch to bulgarian',
    'switch to ukrainian',
    'switch to russian',
    'translate the site',
    'translate site',
    'website layout',
    'change language',
    'change the language',
    'deutsch',
    'bulgarian',
    'ukrainian',
    'russian',
  ]);
}

function actionKey(action: AssistantUiAction): string {
  return [
    action.type,
    action.target ?? '',
    action.locale ?? '',
    action.mode ?? '',
    action.category ?? '',
  ].join('|');
}

function dedupeActions(actions: AssistantUiAction[]): AssistantUiAction[] {
  const seen = new Set<string>();
  const uniqueActions: AssistantUiAction[] = [];

  for (const action of actions) {
    const key = actionKey(action);
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    uniqueActions.push(action);
  }

  return uniqueActions;
}

function withCorrectLanguageAction(
  action: AssistantUiAction,
  messageLocale: SiteLocale,
  layoutLocale: SiteLocale,
): AssistantUiAction {
  if (action.type !== 'switch_language' || messageLocale === layoutLocale) {
    return action;
  }

  return {
    ...action,
    locale: messageLocale,
    label: LANGUAGE_SWITCH_LABELS[messageLocale],
  };
}

export function filterAssistantActions(
  userMessage: string,
  layoutLocale: SiteLocale,
  actions: AssistantUiAction[],
): AssistantUiAction[] {
  const messageLocale = inferMessageLocale(userMessage);
  const namedProject = detectNamedProject(userMessage);
  const allowLanguageSwitch =
    messageLocale !== layoutLocale || hasExplicitLanguageIntent(userMessage);

  const filtered = actions.filter((action) => {
    switch (action.type) {
      case 'scroll_to_project':
        return (
          namedProject !== null &&
          isKnownProjectTarget(action.target) &&
          normalizeProjectTarget(action.target ?? '') === normalizeProjectTarget(namedProject)
        );
      case 'scroll_to_section':
        if (action.target === 'projects') {
          return namedProject !== null || hasProjectsGeneralIntent(userMessage);
        }

        if (action.target === 'background') {
          return hasExperienceIntent(userMessage);
        }

        if (action.target === 'achievements') {
          return hasAchievementIntent(userMessage);
        }

        if (action.target === 'about') {
          return hasAboutIntent(userMessage);
        }

        if (action.target === 'contact') {
          return hasContactIntent(userMessage);
        }

        return false;
      case 'scroll_to_background':
        return hasExperienceIntent(userMessage);
      case 'scroll_to_vault':
        return hasAchievementIntent(userMessage);
      case 'download_cv':
        return hasCvIntent(userMessage) || namedProject !== null || hasExperienceIntent(userMessage);
      case 'switch_language':
        return allowLanguageSwitch;
      case 'open_scheduler':
        return hasSchedulerIntent(userMessage);
      case 'open_metric_drawer':
        return hasMetricsIntent(userMessage);
      case 'set_theme':
        return hasThemeIntent(userMessage);
      case 'open_contact_modal':
        return hasContactIntent(userMessage);
      case 'scroll_to_feedback':
        return hasFeedbackIntent(userMessage);
      default:
        return false;
    }
  });

  const normalized = dedupeActions(
    filtered.map((action) => withCorrectLanguageAction(action, messageLocale, layoutLocale)),
  ).filter((action) => action.type !== 'switch_language' || allowLanguageSwitch);

  if (namedProject === null) {
    return normalized;
  }

  return buildProjectQuestionActions(namedProject, messageLocale, layoutLocale);
}

function isAssistantUiActionType(type: string): type is AssistantUiActionType {
  return VALID_ACTION_TYPES.has(type as AssistantUiActionType);
}

function unescapeTokenValue(value: string): string {
  return value.replace(/\\"/g, '"');
}

function parseActionFields(fields: string): Partial<AssistantUiAction> {
  const parsedFields: Partial<AssistantUiAction> = {};

  for (const fieldMatch of fields.matchAll(UI_ACTION_FIELD_PATTERN)) {
    const [, name, rawValue] = fieldMatch;
    const value = unescapeTokenValue(rawValue);

    if (name === 'target' || name === 'parameter' || name === 'category') {
      parsedFields[name] = value;
      continue;
    }

    if (name === 'locale' && isAssistantLocale(value)) {
      parsedFields.locale = value;
      continue;
    }

    if (name === 'mode' && isAssistantThemeMode(value)) {
      parsedFields.mode = value;
    }
  }

  return parsedFields;
}

function isAssistantLocale(value: string): value is NonNullable<AssistantUiAction['locale']> {
  return value === 'bg' || value === 'de' || value === 'uk' || value === 'ru' || value === 'en';
}

function isAssistantThemeMode(value: string): value is NonNullable<AssistantUiAction['mode']> {
  return value === 'light' || value === 'dark';
}

// ponytail: smoke checks for DotLink filters; upgrade path: vitest suite
if (import.meta.env.DEV) {
  const germanActions = filterAssistantActions('ezahlen mir bitte mehr uber dotlink projekt', 'en', [
    { type: 'scroll_to_section', target: 'projects', label: '🚀 Browse Projects' },
    { type: 'scroll_to_project', target: 'DotLink', label: '🔍 Open DotLink' },
    { type: 'download_cv', label: '📥 Download Verified CV (PDF)' },
    { type: 'open_scheduler', label: '📅 Book a 15-Min Chat' },
    { type: 'open_metric_drawer', category: 'all', label: '📊 Inspect Live Dev Metrics' },
    { type: 'set_theme', mode: 'light', label: '☀️ Engage Light Mode' },
    { type: 'switch_language', locale: 'bg', label: '🌐 Switch Website Layout to Bulgarian' },
  ]);

  console.assert(
    germanActions.length === 4 &&
      germanActions.some((action) => action.type === 'scroll_to_project') &&
      germanActions.some((action) => action.type === 'switch_language' && action.locale === 'de'),
    'DotLink German action filter should keep only project, projects section, CV, and German layout switch.',
  );

  const bulgarianActions = filterAssistantActions('разкажи ми повече за проект дотлинк', 'en', [
    { type: 'switch_language', locale: 'ru', label: '🌐 Switch Website Layout to Russian' },
  ]);

  console.assert(
    bulgarianActions.length === 4 &&
      bulgarianActions.some((action) => action.type === 'scroll_to_project' && action.target === 'DotLink') &&
      bulgarianActions.some((action) => action.type === 'scroll_to_section' && action.target === 'projects') &&
      bulgarianActions.some((action) => action.type === 'download_cv') &&
      bulgarianActions.some((action) => action.type === 'switch_language' && action.locale === 'bg'),
    'DotLink Bulgarian action filter should synthesize project, projects section, CV, and Bulgarian layout switch.',
  );
}
