import appConfig from '@/core/config/app-config';
import { contactEmail } from '@/core/config/build-settings';
import buildSecurityTxt from '@/core/config/security-txt';

export const dynamic = 'force-static';

export const GET = () =>
  new Response(
    buildSecurityTxt({
      reportFormUrl: appConfig.securityReportUrl,
      contactEmail: contactEmail(),
      siteOrigin: appConfig.siteOrigin,
      builtAt: new Date(),
    }),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
