import type { AssistantUiAction, AssistantUiActionType } from '../../../types/assistant';

const UI_ACTION_PATTERN =
  /\[UI_ACTION:\s*([a-z_]+)((?:,\s*[a-z_]+="(?:\\.|[^"\\])*")*)\s*,\s*label="((?:\\.|[^"\\])*)"\]/g;

const UI_ACTION_FIELD_PATTERN = /,\s*([a-z_]+)="((?:\\.|[^"\\])*)"/g;

const VALID_ACTION_TYPES = new Set<AssistantUiActionType>([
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
