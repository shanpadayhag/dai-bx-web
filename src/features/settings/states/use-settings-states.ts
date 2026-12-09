import { useState } from 'react';
import type AppError from '@/core/app-error';
import type { Category } from '@/core/category';
import type { Account } from '@/features/settings/entities/account';
import { SUGGESTED_CATEGORY_COLORS } from '@/features/settings/components/category-list';
import type TimeTrackingSettings from '@/features/tracking/entities/time-tracking-settings';

const useSettingsStates = () => {
  const [account, setAccount] = useState<Account | null>(null);
  const [accountLoadError, setAccountLoadError] = useState<AppError | null>(null);
  const [submittingDialogId, setSubmittingDialogId] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [categories, setCategories] = useState<readonly Category[]>([]);
  const [categoryNameErrors, setCategoryNameErrors] = useState<Readonly<Record<string, string>>>(
    {},
  );
  const [newCategoryColor, setNewCategoryColor] = useState<string>(SUGGESTED_CATEGORY_COLORS[0]);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [deleteTargetCategoryId, setDeleteTargetCategoryId] = useState<Category['id'] | null>(null);
  const [timeTrackingSettings, setTimeTrackingSettings] = useState<TimeTrackingSettings | null>(
    null,
  );
  const [timeTrackingResetCount, setTimeTrackingResetCount] = useState(0);

  return {
    account,
    setAccount,
    accountLoadError,
    setAccountLoadError,
    submittingDialogId,
    setSubmittingDialogId,
    isSigningOut,
    setIsSigningOut,
    categories,
    setCategories,
    categoryNameErrors,
    setCategoryNameErrors,
    newCategoryColor,
    setNewCategoryColor,
    isAddingCategory,
    setIsAddingCategory,
    deleteTargetCategoryId,
    setDeleteTargetCategoryId,
    timeTrackingSettings,
    setTimeTrackingSettings,
    timeTrackingResetCount,
    setTimeTrackingResetCount,
  };
};

export default useSettingsStates;
