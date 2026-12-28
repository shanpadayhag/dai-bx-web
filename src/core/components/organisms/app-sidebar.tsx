import { CalendarDays, KanbanSquare, ListTree, Settings, Sun } from 'lucide-react';
import Logo from '@/core/components/atoms/logo';
import type { ReactNode } from 'react';
import AppNavLink from '@/core/components/molecules/app-nav-link';

const primaryLinks = [
  { href: '/today', label: 'Today', icon: <Sun /> },
  { href: '/tasks', label: 'Tasks', icon: <ListTree /> },
  { href: '/board', label: 'Board', icon: <KanbanSquare /> },
  { href: '/calendar', label: 'Calendar', icon: <CalendarDays /> },
];

type AppSidebarProps = {
  newTask?: ReactNode;
  account?: ReactNode;
};

const AppSidebar = ({ newTask, account }: AppSidebarProps) => (
  <div className="flex h-full flex-col gap-6 p-3">
    <div className="flex items-center justify-between px-1.5 pt-1.5">
      <Logo href="/today" />
    </div>
    {newTask}
    <nav aria-label="Workspace" className="grid gap-0.5">
      {primaryLinks.map((primaryLink) => (
        <AppNavLink key={primaryLink.href} {...primaryLink} />
      ))}
    </nav>
    <div className="mt-auto grid gap-0.5">
      <AppNavLink href="/settings" label="Settings" icon={<Settings />} />
      {account}
    </div>
  </div>
);

export default AppSidebar;
