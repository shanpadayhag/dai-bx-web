import backendAuthSource from '@/features/auth/data_sources/backend/auth-source';
import unsubscribeThisBrowser from '@/features/notifications/actions/unsubscribe-this-browser';

const signOut = async (): Promise<string> => {
  const signOutAnswer = await backendAuthSource.signOut();
  await unsubscribeThisBrowser();
  return signOutAnswer.redirect;
};

export default signOut;
