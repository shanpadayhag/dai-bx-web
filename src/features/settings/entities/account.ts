import type { AccentColor, ThemeMode } from '@/core/appearance';

export type AccountProfile = {
  name: string;
  email: string;
  accentColor: AccentColor;
  theme: ThemeMode;
};

export type Account = AccountProfile & {
  manageUrl: string;
};

export type ProfileChanges = Partial<Pick<AccountProfile, 'accentColor' | 'theme'>>;
