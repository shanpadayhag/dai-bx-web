const readRequired = (settingName: string): string => {
  const settingValue = process.env[settingName]?.trim();
  if (!settingValue) throw new Error(`${settingName} must be set at build time`);
  return settingValue;
};

export const contactEmail = (): string => readRequired('CONTACT_EMAIL');
