import { formatClockRange, formatClockTime } from '@/core/clock-time';
import { wallClockInZone } from '@/core/zoned-time';

const UTC_ZONE_NAME = 'UTC';
const HALF_DAY_MILLIS = 12 * 60 * 60 * 1000;

const deviceTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

const supportedTimeZoneNames = (): string[] =>
  typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];

const timeZoneNames = (keptZoneName: string): string[] => {
  const listedZoneNames = new Set([UTC_ZONE_NAME, ...supportedTimeZoneNames()]);
  listedZoneNames.add(keptZoneName);
  return [...listedZoneNames];
};

const timeZoneOffset = (timeZone: string, moment: Date): string => {
  const offsetText =
    new Intl.DateTimeFormat('en-GB', { timeZone, timeZoneName: 'shortOffset' })
      .formatToParts(moment)
      .find((datePart) => datePart.type === 'timeZoneName')?.value ?? 'GMT';
  return offsetText === 'GMT+0' ? 'GMT' : offsetText;
};

const timeZoneLabel = (timeZone: string, moment: Date): string =>
  `${timeZone.replaceAll('_', ' ')} (${timeZoneOffset(timeZone, moment)})`;

const clockTimeInZone = (moment: Date, timeZone: string): string =>
  wallClockInZone(moment, timeZone).slice(11);

const formatClockInZone = (moment: Date, timeZone: string): string =>
  formatClockTime(clockTimeInZone(moment, timeZone));

const formatClockRangeInZone = (startsAt: Date, endsAt: Date, timeZone: string): string =>
  endsAt.getTime() - startsAt.getTime() >= HALF_DAY_MILLIS
    ? `${formatClockInZone(startsAt, timeZone)} – ${formatClockInZone(endsAt, timeZone)}`
    : formatClockRange(clockTimeInZone(startsAt, timeZone), clockTimeInZone(endsAt, timeZone));

const timeZonePlaceName = (timeZone: string): string =>
  (timeZone.split('/').at(-1) ?? timeZone).replaceAll('_', ' ');

export {
  clockTimeInZone,
  deviceTimeZone,
  formatClockInZone,
  formatClockRangeInZone,
  timeZoneLabel,
  timeZoneNames,
  timeZonePlaceName,
};
