import { useState } from 'react';
import type AppError from '@/core/app-error';
import type { Category } from '@/core/category';
import type CardDetailRecord from '@/features/board/entities/card-detail-record';
import type CardHistoryPage from '@/features/board/entities/card-history-page';
import type CardSchedule from '@/features/board/entities/card-schedule';
import type CardTriggers from '@/features/board/entities/card-triggers';
import type ScheduleRunsPage from '@/features/board/entities/schedule-runs-page';

const useCardItemStates = () => {
  const [openCardId, setOpenCardId] = useState<string | null>(null);
  const [openCardDetail, setOpenCardDetail] = useState<CardDetailRecord | null>(null);
  const [cardLoadError, setCardLoadError] = useState<AppError | null>(null);
  const [openCardSchedules, setOpenCardSchedules] = useState<readonly CardSchedule[] | null>(null);
  const [scheduleRunsPages, setScheduleRunsPages] = useState<
    Readonly<Record<string, ScheduleRunsPage>>
  >({});
  const [scheduleCategories, setScheduleCategories] = useState<readonly Category[] | null>(null);
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [openCardTriggers, setOpenCardTriggers] = useState<CardTriggers | null>(null);
  const [cardHistoryPage, setCardHistoryPage] = useState<CardHistoryPage | null>(null);

  return {
    openCardId,
    setOpenCardId,
    openCardDetail,
    setOpenCardDetail,
    cardLoadError,
    setCardLoadError,
    openCardSchedules,
    setOpenCardSchedules,
    scheduleRunsPages,
    setScheduleRunsPages,
    scheduleCategories,
    setScheduleCategories,
    isSavingSchedule,
    setIsSavingSchedule,
    openCardTriggers,
    setOpenCardTriggers,
    cardHistoryPage,
    setCardHistoryPage,
  };
};

export type CardItemStates = ReturnType<typeof useCardItemStates>;
export default useCardItemStates;
