/**
 * Query Parser for GitHub-style search/filter syntax
 * Supports: is:open, is:closed, label:bug, author:name, assignee:name, project:name, milestone:name
 * Plus free-text search
 */

export interface ParsedQuery {
  status?: 'open' | 'closed';
  labels: string[];
  authors: string[];
  assignees: string[];
  projects: string[];
  milestones: string[];
  sort?: 'newest' | 'oldest';
  searchText: string;
}

export function parseQuery(queryString: string): ParsedQuery {
  const result: ParsedQuery = {
    labels: [],
    authors: [],
    assignees: [],
    projects: [],
    milestones: [],
    searchText: '',
  };

  if (!queryString.trim()) {
    return result;
  }

  // Split by spaces but respect quoted strings
  const tokens = queryString.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
  const freeTextTokens: string[] = [];

  for (const token of tokens) {
    const trimmed = token.replace(/^"|"$/g, '');
    
    // Check if it's a qualifier (key:value)
    if (trimmed.includes(':')) {
      const [key, value] = trimmed.split(':');
      const cleanValue = value.toLowerCase();

      switch (key.toLowerCase()) {
        case 'is':
          if (cleanValue === 'open' || cleanValue === 'closed') {
            result.status = cleanValue;
          }
          break;
        case 'label':
          if (cleanValue && !result.labels.includes(cleanValue)) {
            result.labels.push(cleanValue);
          }
          break;
        case 'author':
          if (cleanValue && !result.authors.includes(cleanValue)) {
            result.authors.push(cleanValue);
          }
          break;
        case 'assignee':
          if (cleanValue && !result.assignees.includes(cleanValue)) {
            result.assignees.push(cleanValue);
          }
          break;
        case 'project':
          if (cleanValue && !result.projects.includes(cleanValue)) {
            result.projects.push(cleanValue);
          }
          break;
        case 'milestone':
          if (cleanValue && !result.milestones.includes(cleanValue)) {
            result.milestones.push(cleanValue);
          }
          break;
        case 'sort':
          if (cleanValue === 'newest' || cleanValue === 'oldest') {
            result.sort = cleanValue;
          }
          break;
        default:
          // Unknown qualifier, treat as free text
          freeTextTokens.push(trimmed);
      }
    } else {
      // Free text
      freeTextTokens.push(trimmed);
    }
  }

  result.searchText = freeTextTokens.join(' ').toLowerCase();
  return result;
}

export function buildQueryString(parsed: ParsedQuery): string {
  const parts: string[] = [];

  if (parsed.status) {
    parts.push(`is:${parsed.status}`);
  }

  parsed.labels.forEach(label => {
    parts.push(`label:${label}`);
  });

  parsed.authors.forEach(author => {
    parts.push(`author:${author}`);
  });

  parsed.assignees.forEach(assignee => {
    parts.push(`assignee:${assignee}`);
  });

  parsed.projects.forEach(project => {
    parts.push(`project:${project}`);
  });

  parsed.milestones.forEach(milestone => {
    parts.push(`milestone:${milestone}`);
  });

  if (parsed.sort) {
    parts.push(`sort:${parsed.sort}`);
  }

  if (parsed.searchText) {
    parts.push(parsed.searchText);
  }

  return parts.join(' ');
}

export function toggleQualifier(
  queryString: string,
  key: string,
  value: string,
  shouldAdd: boolean
): string {
  const parsed = parseQuery(queryString);
  const valueKey = (key.toLowerCase() + 's') as keyof ParsedQuery;

  if (Array.isArray(parsed[valueKey])) {
    const arr = parsed[valueKey] as string[];
    const index = arr.indexOf(value.toLowerCase());

    if (shouldAdd && index === -1) {
      arr.push(value.toLowerCase());
    } else if (!shouldAdd && index !== -1) {
      arr.splice(index, 1);
    }
  } else if (key.toLowerCase() === 'is') {
    parsed.status = shouldAdd ? (value as 'open' | 'closed') : undefined;
  }

  return buildQueryString(parsed);
}

export function hasQualifier(parsed: ParsedQuery, key: string, value: string): boolean {
  const valueKey = (key.toLowerCase() + 's') as keyof ParsedQuery;

  if (Array.isArray(parsed[valueKey])) {
    return (parsed[valueKey] as string[]).includes(value.toLowerCase());
  } else if (key.toLowerCase() === 'is') {
    return parsed.status === value;
  }

  return false;
}
