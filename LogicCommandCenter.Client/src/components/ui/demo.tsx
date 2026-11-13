import { Activity, Component, HomeIcon, Mail, Package, ScrollText, SunMoon } from 'lucide-react';
import { Dock, DockIcon, DockItem, DockLabel } from '@/components/ui/dock';

const data = [
  { title: 'Home', icon: HomeIcon },
  { title: 'Products', icon: Package },
  { title: 'Components', icon: Component },
  { title: 'Activity', icon: Activity },
  { title: 'Change Log', icon: ScrollText },
  { title: 'Email', icon: Mail },
  { title: 'Theme', icon: SunMoon },
];

export function AppleStyleDock() {
  return (
    <div className="absolute bottom-2 left-1/2 max-w-full -translate-x-1/2">
      <Dock className="items-end gap-4 rounded-2xl bg-gray-50 px-4 pb-3 dark:bg-neutral-900">
        {data.map(({ icon: Icon, title }) => (
          <DockItem aria-label={title} className="aspect-square rounded-full bg-gray-200 dark:bg-neutral-800" key={title}>
            <DockLabel>{title}</DockLabel>
            <DockIcon><Icon className="h-full w-full text-neutral-600 dark:text-neutral-300" /></DockIcon>
          </DockItem>
        ))}
      </Dock>
    </div>
  );
}
