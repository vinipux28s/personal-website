export type TimelineFilterValue = 'all' | 'work' | 'education';

type Option = { value: TimelineFilterValue; label: string; count: number };

export function TimelineFilter({ options, value, onChange, label }: {
  options: Option[];
  value: TimelineFilterValue;
  onChange: (value: TimelineFilterValue) => void;
  label: string;
}) {
  const activeIndex = options.findIndex((option) => option.value === value);
  return (
    <div role="group" aria-label={label} className="background-filters">
      <span aria-hidden="true" className="background-filter-indicator" style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${activeIndex * 100}%)` }} />
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} aria-controls="background-timeline" onClick={() => onChange(option.value)}>
          <span>{option.label}</span>
          <span className="background-filter-count">{String(option.count).padStart(2, '0')}</span>
        </button>
      ))}
    </div>
  );
}
