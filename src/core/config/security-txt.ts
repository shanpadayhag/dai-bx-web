const DAYS_VALID = 365;
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

type SecurityTxtFacts = {
  reportFormUrl: string;
  contactEmail: string;
  siteOrigin: string;
  builtAt: Date;
};

const buildSecurityTxt = ({
  reportFormUrl,
  contactEmail,
  siteOrigin,
  builtAt,
}: SecurityTxtFacts): string => {
  const expiresAt = new Date(builtAt.getTime() + DAYS_VALID * DAY_IN_MILLISECONDS);
  return [
    `Contact: ${reportFormUrl}`,
    `Contact: mailto:${contactEmail}`,
    `Expires: ${expiresAt.toISOString().replace(/\.\d{3}Z$/, 'Z')}`,
    'Preferred-Languages: en',
    `Canonical: ${siteOrigin}/.well-known/security.txt`,
    `Policy: ${siteOrigin}/security`,
    '',
  ].join('\n');
};

export default buildSecurityTxt;
