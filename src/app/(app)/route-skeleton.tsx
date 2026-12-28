'use client';

import { usePathname } from 'next/navigation';
import type { ComponentType } from 'react';
import ActivityPageSkeleton from '@/features/activity/components/activity-page-skeleton';
import BoardPageSkeleton from '@/features/board/components/board-page-skeleton';
import CalendarPageSkeleton from '@/features/calendar/components/calendar-page-skeleton';
import SettingsPageSkeleton from '@/features/settings/components/settings-page-skeleton';
import TasksPageSkeleton from '@/features/tasks/components/tasks-page-skeleton';
import TodayPageSkeleton from '@/features/today/components/today-page-skeleton';

const pageSkeletons: Readonly<Record<string, ComponentType>> = {
  activity: ActivityPageSkeleton,
  board: BoardPageSkeleton,
  calendar: CalendarPageSkeleton,
  settings: SettingsPageSkeleton,
  tasks: TasksPageSkeleton,
  today: TodayPageSkeleton,
};

const RouteSkeleton = () => {
  const [, pageName = ''] = usePathname().split('/');
  const PageSkeleton = pageSkeletons[pageName] ?? TodayPageSkeleton;
  return <PageSkeleton />;
};

export default RouteSkeleton;
