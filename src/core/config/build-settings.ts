const readRequired = (settingName: string): string => {
  const settingValue = process.env[settingName]?.trim();
  if (!settingValue) throw new Error(`${settingName} must be set at build time`);
  return settingValue;
};

const EMAIL_ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const contactEmail = (): string => {
  const settingValue = readRequired('CONTACT_EMAIL');
  if (!EMAIL_ADDRESS.test(settingValue)) throw new Error('CONTACT_EMAIL must be an email address');
  return settingValue;
};
