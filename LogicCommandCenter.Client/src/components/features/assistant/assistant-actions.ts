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
  'open_blog',
  'open_blog_post',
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
  const seen = new Set<string>();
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
      if (type === 'open_blog_post' && (!parsedFields.target || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(parsedFields.target))) return '';
      const identity = JSON.stringify([type, parsedFields]);
      if (seen.has(identity)) return '';
      seen.add(identity);

      actions.push({
        type,
        ...parsedFields,
        label: unescapeTokenValue(label),
      });

      return '';
    })
    .replace(/\[UI_ACTION:[\s\S]*$/, '')
    .trim();

  return { content, actions };
}

export function assistantBlogHref(action: AssistantUiAction): string | undefined {
  if (action.type === 'open_blog') return '/blog';
  if (action.type === 'open_blog_post' && action.target && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(action.target))
    return '/blog/' + encodeURIComponent(action.target);
  return undefined;
}

function isAssistantUiActionType(type: string): type is AssistantUiActionType {
  return VALID_ACTION_TYPES.has(type as AssistantUiActionType);
}

function unescapeTokenValue(value: string): string {
  return value.replace(/\\(["\\])/g, '$1');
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
