import type { Metadata } from 'next';
import { contactEmail } from '@/core/config/build-settings';
import PrivacyPage from '@/features/privacy/pages/privacy-page';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What DaiBX keeps about you, why, where and for how long.',
};

const PrivacyRoute = () => <PrivacyPage contactEmail={contactEmail()} />;

export default PrivacyRoute;
