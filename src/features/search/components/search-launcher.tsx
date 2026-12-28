'use client';

import SearchButton from '@/features/search/components/search-button';
import SearchPanel from '@/features/search/components/search-panel';
import { SEARCH_PANEL_ID } from '@/features/search/events/use-search-events';

const SearchLauncher = () => (
  <>
    <SearchButton panelId={SEARCH_PANEL_ID} />
    <SearchPanel />
  </>
);

export default SearchLauncher;
