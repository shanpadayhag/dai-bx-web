import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import MessageToaster from '@/core/components/organisms/message-toaster';
import { APPEARANCE_BOOT_SCRIPT } from '@/core/appearance';
import appConfig from '@/core/config/app-config';
import { IOS_INPUT_ZOOM_SCRIPT } from '@/core/ios-input-zoom';
import FONT_VARIABLES from '@/core/styles/font-variables';
import '@/core/styles/globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(appConfig.siteOrigin),
  manifest: '/manifest.webmanifest',
  title: { default: 'DaiBX — tasks, board and calendar in one place', template: '%s · DaiBX' },
  description:
    'An open-source workspace where nested tasks, a board and a calendar share one source of truth. Start a task and your calendar records it.',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#080c18' },
  ],
};

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="en" className={FONT_VARIABLES} suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOT_SCRIPT }} />
      <script dangerouslySetInnerHTML={{ __html: IOS_INPUT_ZOOM_SCRIPT }} />
    </head>
    <body className="min-h-dvh">
      {children}
      <MessageToaster />
    </body>
  </html>
);

export default RootLayout;
