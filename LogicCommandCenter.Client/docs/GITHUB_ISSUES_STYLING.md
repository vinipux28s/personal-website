# GitHub Issues Replica - Styling Documentation

## Overview
The feedback section is designed as a pixel-perfect replica of GitHub's Issues interface using Primer CSS and Primer React components.

## Design System

### Color Scheme
- **Theme**: Dark mode (`dark_dimmed`)
- **Primary Palette**: Primer CSS design tokens
  - Background: `var(--bgColor-canvas-default)`
  - Subtle background: `var(--bgColor-canvas-subtle)`
  - Borders: `var(--borderColor-default)`, `var(--borderColor-muted)`
  - Success (open): `var(--fgColor-success)`
  - Done (closed): `var(--fgColor-done)`

### Key Components

#### 1. Issue List Container
- Border radius: `6px`
- Border: `1px solid var(--borderColor-default)`
- Background: `var(--bgColor-canvas-default)`
- Overflow: `hidden`

#### 2. Issue Item (CommentCard)
**Visual States:**
- Default: `var(--bgColor-canvas-default)`
- Selected: `var(--bgColor-canvas-subtle)`
- Hover: `var(--bgColor-canvas-subtle)` (when not selected)

**Border Strategy:**
- All items: `1px solid var(--borderColor-default)` on left, right, bottom
- First item only: `1px solid var(--borderColor-default)` on top
- Subsequent items: `borderTop: none` (prevents double borders)

**Layout:**
```
┌─────────────────────────────────────────┐
│ [✓] [●] Title with labels               │
│         Author • timestamp • reactions  │
└─────────────────────────────────────────┘
```

#### 3. Status Icons
- Open: `IssueOpenedIcon` with `--fgColor-success`
- Closed: `IssueClosedIcon` with `--fgColor-done`
- Size: 16px

#### 4. Labels
- Rounded pill design
- Color mapping in `getLabelColor()` function
- Dynamic background, text, and border colors

### Primer CSS Integration

**Import Strategy:**
```css
@layer primer {
  @import '@primer/css/dist/primer.css';
}
```
- Uses CSS layers to prevent conflicts with Tailwind
- Primer loads before Tailwind to establish base styles
- Custom theme.css overrides applied last

### Interactive Elements

#### Hover Behavior
Implemented via JavaScript for precise control:
```tsx
onMouseEnter={(e) => {
  if (!isSelected) 
    e.currentTarget.style.backgroundColor = 'var(--bgColor-canvas-subtle)';
}}
```

#### Selection
- Checkbox integration with Primer `<Checkbox>` component
- Visual feedback via background color change
- Multi-select support with `Set<number>`

### Typography
- Headings: Primer `<Heading>` component
- Body text: Primer `<Text>` component
- Code/monospace: Markdown rendering via `@primer/css/dist/markdown.css`

### Search & Filters
- GitHub-style query parser (e.g., `is:open label:bug`)
- Filter dropdowns using `ActionMenu` and `ActionList`
- Search input with Primer `<TextInput>` and icon support

## Visual Regression Prevention

### Critical Checkpoints
1. **Item Borders**: Each item must have visible borders on all sides (first item includes top)
2. **Hover States**: Background changes to subtle variant on hover
3. **Selection**: Selected items maintain subtle background consistently
4. **Icons**: Status icons display with correct colors
5. **Labels**: Pills render with proper colors and spacing
6. **Dark Mode**: All CSS variables resolve correctly in dark theme

### Testing Checklist
- [ ] First item shows top border
- [ ] Subsequent items don't have double borders between them
- [ ] Hover state works and doesn't conflict with selection
- [ ] Selected items remain highlighted when hovering other items
- [ ] Status icons (open/closed) render with correct colors
- [ ] Label colors match GitHub's palette
- [ ] Search bar and filters styled correctly
- [ ] No style leakage to other portfolio sections

## Known Primer React Version Constraints
- **Deprecated**: `sx` prop (removed in newer versions)
- **Replaced with**: `style` prop for inline styles
- **Button variants**: Use `default`, `primary`, `danger`, `invisible` (not `outline`)

## Files
- **Main Component**: `src/components/features/issues/FeedbackSection.tsx`
- **Styles**: `src/styles/index.css` (Primer import)
- **Types**: `src/types/guestbook.ts`

## Maintenance Notes
- Keep Primer CSS and Primer React versions in sync
- Test dark mode after any theme changes
- Verify border rendering after layout modifications
- Check Tailwind conflicts if global styles change
