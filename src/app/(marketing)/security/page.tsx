import type { Metadata } from 'next';
import { contactEmail } from '@/core/config/build-settings';
import SecurityPage from '@/features/security/pages/security-page';

export const metadata: Metadata = {
  title: 'Security',
  description: 'How DaiBX protects what you write, and how to report a problem.',
};

const SecurityRoute = () => <SecurityPage contactEmail={contactEmail()} />;

export default SecurityRoute;
