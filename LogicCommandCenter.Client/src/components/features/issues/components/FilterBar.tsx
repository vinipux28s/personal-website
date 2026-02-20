/**
 * FilterBar - Issue list filter dropdowns and search bar
 * Extracts the complex filter UI from IssueListPage for reuse
 * Matches GitHub's filter bar: Labels, Projects, Milestones, Assignee, Sort dropdowns
 */
import { ActionMenu, ActionList, TextInput, Button } from '@primer/react';
import { SearchIcon, TagIcon, XIcon, MilestoneIcon } from '@primer/octicons-react';
import { LABEL_CONFIG, type CommentLabel } from '../../../../types/guestbook';

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSearchSubmit: () => void;
  selectedLabels?: string[];
  onLabelToggle?: (label: string) => void;
  selectedAssignee?: string;
  onAssigneeChange?: (assignee: string | undefined) => void;
  sortField: string;
  sortDirection: 'asc' | 'desc';
  onSortChange: (field: string, direction: 'asc' | 'desc') => void;
  onClearFilters?: () => void;
  hasActiveFilters?: boolean;
}

const SORT_OPTIONS = [
  { label: 'Newest', field: 'created', direction: 'desc' as const },
  { label: 'Oldest', field: 'created', direction: 'asc' as const },
  { label: 'Most commented', field: 'comments', direction: 'desc' as const },
  { label: 'Least commented', field: 'comments', direction: 'asc' as const },
  { label: 'Recently updated', field: 'updated', direction: 'desc' as const },
  { label: 'Least recently updated', field: 'updated', direction: 'asc' as const },
  { label: 'Most reacted', field: 'reactions', direction: 'desc' as const },
  { label: 'Least reacted', field: 'reactions', direction: 'asc' as const },
];

export function FilterBar({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  selectedLabels = [],
  onLabelToggle,
  sortField,
  sortDirection,
  onSortChange,
  onClearFilters,
  hasActiveFilters,
}: FilterBarProps) {
  const currentSort = SORT_OPTIONS.find(o => o.field === sortField && o.direction === sortDirection);

  return (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'stretch', width: '100%' }}>
      {/* Search Input */}
      <div style={{ flex: 1 }}>
        <TextInput
          leadingVisual={SearchIcon}
          placeholder="Search all issues"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') onSearchSubmit(); }}
          block
          style={{
            backgroundColor: 'var(--bgColor-canvas-default)',
            border: '1px solid var(--borderColor-default)',
            color: 'var(--fgColor-default)',
          }}
        />
      </div>

      {/* Label Filter */}
      {onLabelToggle && (
        <ActionMenu>
          <ActionMenu.Button>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <TagIcon size={16} />
              Label
              {selectedLabels.length > 0 && (
                <span style={{
                  backgroundColor: 'var(--bgColor-accent-emphasis)',
                  color: '#fff',
                  borderRadius: '10px',
                  padding: '0 6px',
                  fontSize: '11px',
                  fontWeight: 600,
                  marginLeft: '2px',
                }}>
                  {selectedLabels.length}
                </span>
              )}
            </span>
          </ActionMenu.Button>
          <ActionMenu.Overlay width="medium">
            <ActionList selectionVariant="multiple">
              <ActionList.Group title="Filter by label">
                {(Object.keys(LABEL_CONFIG) as CommentLabel[]).map(label => (
                  <ActionList.Item
                    key={label}
                    selected={selectedLabels.includes(label)}
                    onSelect={() => onLabelToggle(label)}
                  >
                    <ActionList.LeadingVisual>
                      <span style={{
                        display: 'inline-block',
                        width: '14px',
                        height: '14px',
                        borderRadius: '50%',
                        backgroundColor: LABEL_CONFIG[label].color,
                      }} />
                    </ActionList.LeadingVisual>
                    <span style={{ textTransform: 'capitalize' }}>{label}</span>
                    <ActionList.Description>{LABEL_CONFIG[label].description}</ActionList.Description>
                  </ActionList.Item>
                ))}
              </ActionList.Group>
            </ActionList>
          </ActionMenu.Overlay>
        </ActionMenu>
      )}

      {/* Milestone placeholder */}
      <ActionMenu>
        <ActionMenu.Button>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <MilestoneIcon size={16} />
            Milestones
          </span>
        </ActionMenu.Button>
        <ActionMenu.Overlay width="medium">
          <ActionList>
            <ActionList.Item disabled>No milestones</ActionList.Item>
          </ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>

      {/* Sort Dropdown */}
      <ActionMenu>
        <ActionMenu.Button>
          Sort{currentSort ? `: ${currentSort.label}` : ''}
        </ActionMenu.Button>
        <ActionMenu.Overlay width="medium">
          <ActionList selectionVariant="single">
            <ActionList.Group title="Sort by">
              {SORT_OPTIONS.map(opt => (
                <ActionList.Item
                  key={`${opt.field}-${opt.direction}`}
                  selected={sortField === opt.field && sortDirection === opt.direction}
                  onSelect={() => onSortChange(opt.field, opt.direction)}
                >
                  {opt.label}
                </ActionList.Item>
              ))}
            </ActionList.Group>
          </ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>

      {/* Clear Filters */}
      {hasActiveFilters && onClearFilters && (
        <Button
          onClick={onClearFilters}
          variant="invisible"
          size="small"
          style={{ color: 'var(--fgColor-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}
        >
          <XIcon size={16} />
          Clear
        </Button>
      )}
    </div>
  );
}

export { SORT_OPTIONS };
