type Meridiem = 'AM' | 'PM';

type MinuteStep = 1 | 5 | 10 | 15 | 30;

type ClockParts = {
  hour: number;
  minute: number;
  meridiem: Meridiem;
};

const CLOCK_TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DEGREES_PER_HOUR = 30;
const DEGREES_PER_MINUTE = 6;
const MINUTES_PER_HOUR = 60;
const DEAD_CENTER_RADIUS = 24;

const padTwo = (value: number): string => String(value).padStart(2, '0');

const toClockParts = (clockTime: string): ClockParts => {
  const match = CLOCK_TIME_PATTERN.exec(clockTime);
  if (!match) throw new RangeError(`"${clockTime}" is not an HH:mm clock time`);
  const hours = Number(match[1]);
  return {
    hour: hours % 12 === 0 ? 12 : hours % 12,
    minute: Number(match[2]),
    meridiem: hours < 12 ? 'AM' : 'PM',
  };
};

const fromClockParts = ({ hour, minute, meridiem }: ClockParts): string =>
  `${padTwo((hour % 12) + (meridiem === 'PM' ? 12 : 0))}:${padTwo(minute)}`;

const formatClockTime = (clockTime: string): string => {
  const { hour, minute, meridiem } = toClockParts(clockTime);
  return `${hour}:${padTwo(minute)} ${meridiem}`;
};

const formatClockRange = (startTime: string, endTime: string): string => {
  const start = toClockParts(startTime);
  const isInOneHalf = start.meridiem === toClockParts(endTime).meridiem && startTime < endTime;
  const startText = isInOneHalf
    ? `${start.hour}:${padTwo(start.minute)}`
    : formatClockTime(startTime);
  return `${startText} – ${formatClockTime(endTime)}`;
};

const withTypedHour = (clockParts: ClockParts, typedHour: number): ClockParts => ({
  ...clockParts,
  hour: typedHour % 12 === 0 ? 12 : typedHour % 12,
  meridiem: typedHour > 12 ? 'PM' : typedHour === 0 ? 'AM' : clockParts.meridiem,
});

const hourAfter = (clockTime: string): string =>
  clockTime === ''
    ? ''
    : `${padTwo((Number(clockTime.slice(0, 2)) + 1) % 24)}:${clockTime.slice(3, 5)}`;

const nearestMinute = (minute: number, minuteStep: MinuteStep): number =>
  Math.min(Math.round(minute / minuteStep) * minuteStep, MINUTES_PER_HOUR - minuteStep);

const steppedHour = (hour: number, direction: 1 | -1): number =>
  ((hour - 1 + direction + 12) % 12) + 1;

const steppedMinute = (minute: number, minuteStep: MinuteStep, direction: 1 | -1): number => {
  const nextMinute =
    direction === 1
      ? (Math.floor(minute / minuteStep) + 1) * minuteStep
      : (Math.ceil(minute / minuteStep) - 1) * minuteStep;
  return (nextMinute + MINUTES_PER_HOUR) % MINUTES_PER_HOUR;
};

const dialDegrees = (offsetX: number, offsetY: number): number | null => {
  if (Math.hypot(offsetX, offsetY) < DEAD_CENTER_RADIUS) return null;
  return ((Math.atan2(offsetX, -offsetY) * 180) / Math.PI + 360) % 360;
};

const hourAtDegrees = (degrees: number): number =>
  Math.round(degrees / DEGREES_PER_HOUR) % 12 || 12;

const minuteAtDegrees = (degrees: number, minuteStep: MinuteStep): number =>
  (Math.round(degrees / (DEGREES_PER_MINUTE * minuteStep)) * minuteStep) % MINUTES_PER_HOUR;

const degreesOfHour = (hour: number): number => (hour % 12) * DEGREES_PER_HOUR;

const degreesOfMinute = (minute: number): number => minute * DEGREES_PER_MINUTE;

const turnTheShortWay = (currentTurn: number, targetDegrees: number): number =>
  currentTurn + ((((targetDegrees - currentTurn) % 360) + 540) % 360) - 180;

export type { ClockParts, Meridiem, MinuteStep };
export {
  degreesOfHour,
  degreesOfMinute,
  dialDegrees,
  formatClockRange,
  formatClockTime,
  fromClockParts,
  hourAfter,
  hourAtDegrees,
  minuteAtDegrees,
  nearestMinute,
  padTwo,
  steppedHour,
  steppedMinute,
  toClockParts,
  turnTheShortWay,
  withTypedHour,
};
