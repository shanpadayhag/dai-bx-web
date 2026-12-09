import apiClient from '@/core/api/api-client';
import type { Account, AccountProfile, ProfileChanges } from '@/features/settings/entities/account';

const backendAccountSource = {
  find: () => apiClient.get<Account>('/account'),
  updateProfile: (profileChanges: ProfileChanges) =>
    apiClient.patch<AccountProfile>('/account', profileChanges),
};

export default backendAccountSource;
