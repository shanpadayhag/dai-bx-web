import type { ReactNode } from 'react';
import OpeningScreen from '@/app/(app)/opening-screen';
import AppShell from '@/core/components/templates/app-shell';
import SessionGate from '@/features/auth/components/session-gate';
import SidebarAccount from '@/features/auth/components/sidebar-account';
import CrashReporter from '@/features/crash-reports/components/crash-reporter';
import DeviceRegistration from '@/features/notifications/components/device-registration';
import NotificationBell from '@/features/notifications/components/notification-bell';
import SearchLauncher from '@/features/search/components/search-launcher';
import QuickAddButton from '@/features/tasks/components/quick-add-button';
import QuickAddTask from '@/features/tasks/components/quick-add-task';
import TrackingPill from '@/features/tracking/components/tracking-pill';
import TrackingProvider from '@/features/tracking/components/tracking-provider';

const ProductLayout = ({ children }: { children: ReactNode }) => (
  <SessionGate openingScreen={<OpeningScreen />}>
    <TrackingProvider>
      <CrashReporter />
      <DeviceRegistration />
      <AppShell
        sidebarNewTask={<QuickAddButton />}
        sidebarAccount={<SidebarAccount />}
        topbarSearch={<SearchLauncher />}
        topbarEnd={
          <>
            <TrackingPill />
            <NotificationBell />
          </>
        }
        overlays={<QuickAddTask />}
      >
        {children}
      </AppShell>
    </TrackingProvider>
  </SessionGate>
);

export default ProductLayout;
