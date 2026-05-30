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
    <div className="feedback-panel flex w-full flex-wrap items-stretch gap-2 rounded-2xl p-2">
      <div className="min-w-[240px] flex-1">
        <TextInput
          leadingVisual={SearchIcon}
          placeholder="Search all issues"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') onSearchSubmit(); }}
          block
          className="feedback-input"
        />
      </div>

      {onLabelToggle && (
        <ActionMenu>
          <ActionMenu.Button className="feedback-button-secondary rounded-xl">
            <span className="inline-flex items-center gap-1.5">
              <TagIcon size={16} />
              Label
              {selectedLabels.length > 0 && (
                <span className="rounded-full bg-[#0070f3]/15 px-2 py-0.5 text-[11px] font-semibold text-[#8bd6ff]">
                  {selectedLabels.length}
                </span>
              )}
            </span>
          </ActionMenu.Button>
          <ActionMenu.Overlay width="medium">
            <ActionList>
              <ActionList.Group title="Filter by label">
                {(Object.keys(LABEL_CONFIG) as CommentLabel[]).map(label => (
                  <ActionList.Item
                    key={label}
                    selected={selectedLabels.includes(label)}
                    onSelect={() => onLabelToggle(label)}
                  >
                    <ActionList.LeadingVisual>
                      <span
                        style={{ backgroundColor: LABEL_CONFIG[label].color }}
                        className="inline-block h-3.5 w-3.5 rounded-full"
                      />
                    </ActionList.LeadingVisual>
                    <span className="capitalize">{label}</span>
                    <ActionList.Description>{LABEL_CONFIG[label].description}</ActionList.Description>
                  </ActionList.Item>
                ))}
              </ActionList.Group>
            </ActionList>
          </ActionMenu.Overlay>
        </ActionMenu>
      )}

      <ActionMenu>
        <ActionMenu.Button className="feedback-button-secondary rounded-xl">
          <span className="inline-flex items-center gap-1.5">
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

      <ActionMenu>
        <ActionMenu.Button className="feedback-button-secondary rounded-xl">
          Sort{currentSort ? `: ${currentSort.label}` : ''}
        </ActionMenu.Button>
        <ActionMenu.Overlay width="medium">
          <ActionList>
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

      {hasActiveFilters && onClearFilters && (
        <Button
          onClick={onClearFilters}
          variant="invisible"
          size="small"
          className="feedback-button-secondary rounded-xl"
        >
          <XIcon size={16} />
          Clear
        </Button>
      )}
    </div>
  );
}

export { SORT_OPTIONS };
