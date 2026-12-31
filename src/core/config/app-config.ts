const appConfig = {
  backendPath: '/backend',
  productName: 'DaiBX',
  version: process.env.APP_VERSION ?? '0.0.0',
  siteOrigin: 'https://dai-bx.vercel.app',
  accountsOrigin: 'https://sp-account.vercel.app',
  repositoryUrl: 'https://github.com/shanpadayhag/dai-bx-web',
  securityReportUrl: 'https://github.com/shanpadayhag/dai-bx-web/security/advisories/new',
  complianceUrl: 'https://github.com/shanpadayhag/dai-bx-api/tree/master/docs/compliance',
} as const;

export default appConfig;
