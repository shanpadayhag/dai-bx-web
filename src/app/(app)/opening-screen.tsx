import RouteSkeleton from '@/app/(app)/route-skeleton';
import Skeleton from '@/core/components/atoms/skeleton';
import NewTaskButton from '@/core/components/molecules/new-task-button';
import AppShell from '@/core/components/templates/app-shell';
import SidebarAccountSkeleton from '@/features/auth/components/sidebar-account-skeleton';
import SearchButton from '@/features/search/components/search-button';

const OpeningScreen = () => (
  <AppShell
    sidebarNewTask={<NewTaskButton isDisabled />}
    sidebarAccount={<SidebarAccountSkeleton />}
    topbarSearch={<SearchButton />}
    topbarEnd={<Skeleton className="size-8 rounded-lg" />}
  >
    <RouteSkeleton />
  </AppShell>
);

export default OpeningScreen;
