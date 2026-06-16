import type { AssistantUiAction, AssistantUiActionType } from '../../../types/assistant';

const UI_ACTION_PATTERN =
  /\[UI_ACTION:\s*([a-z_]+)(?:,\s*(target|parameter)="((?:\\.|[^"\\])*)")?,\s*label="((?:\\.|[^"\\])*)"\]/g;

const VALID_ACTION_TYPES = new Set<AssistantUiActionType>([
  'scroll_to_project',
  'scroll_to_background',
  'scroll_to_vault',
  'open_contact_modal',
  'download_cv',
  'open_scheduler',
  'scroll_to_feedback',
]);

export interface ParsedAssistantContent {
  content: string;
  actions: AssistantUiAction[];
}

export function parseAssistantContent(rawContent: string): ParsedAssistantContent {
  const actions: AssistantUiAction[] = [];
  const content = rawContent
    .replace(UI_ACTION_PATTERN, (_match, type: string, parameterName: string | undefined, parameterValue: string | undefined, label: string) => {
      if (!isAssistantUiActionType(type)) {
        return '';
      }

      actions.push({
        type,
        ...(parameterName === 'target' ? { target: unescapeTokenValue(parameterValue ?? '') } : {}),
        ...(parameterName === 'parameter' ? { parameter: unescapeTokenValue(parameterValue ?? '') } : {}),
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
