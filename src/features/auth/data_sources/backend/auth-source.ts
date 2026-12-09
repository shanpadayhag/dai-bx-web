import apiClient from '@/core/api/api-client';

type SignOutAnswer = {
  redirect: string;
};

const backendAuthSource = {
  signOut: () => apiClient.post<SignOutAnswer>('/auth/sign-out'),
};

export default backendAuthSource;
