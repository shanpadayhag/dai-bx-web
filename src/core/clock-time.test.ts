import { expect, test } from 'vitest';
import {
  degreesOfHour,
  degreesOfMinute,
  dialDegrees,
  formatClockRange,
  formatClockTime,
  fromClockParts,
  hourAtDegrees,
  minuteAtDegrees,
  nearestMinute,
  steppedHour,
  steppedMinute,
  toClockParts,
  turnTheShortWay,
  withTypedHour,
} from '@/core/clock-time';

const pointAt = (degrees: number, distance: number) => {
  const radians = (degrees * Math.PI) / 180;
  return [distance * Math.sin(radians), -distance * Math.cos(radians)] as const;
};

const degreesAt = (degrees: number, distance = 100): number => {
  const foundDegrees = dialDegrees(...pointAt(degrees, distance));
  if (foundDegrees === null) throw new Error('the point is in the dead centre');
  return foundDegrees;
};

test('midnight and noon read as 12 AM and 12 PM', () => {
  expect(toClockParts('00:00')).toEqual({ hour: 12, minute: 0, meridiem: 'AM' });
  expect(toClockParts('12:00')).toEqual({ hour: 12, minute: 0, meridiem: 'PM' });
});

test('12-hour parts go back to the same 24-hour clock time', () => {
  expect(fromClockParts({ hour: 12, minute: 0, meridiem: 'AM' })).toBe('00:00');
  expect(fromClockParts({ hour: 12, minute: 30, meridiem: 'PM' })).toBe('12:30');
  expect(fromClockParts({ hour: 10, minute: 5, meridiem: 'PM' })).toBe('22:05');
});

test('a clock time is shown in 12-hour form', () => {
  expect(formatClockTime('14:05')).toBe('2:05 PM');
  expect(formatClockTime('00:30')).toBe('12:30 AM');
});

test('a malformed clock time is rejected', () => {
  expect(() => toClockParts('24:00')).toThrow(RangeError);
  expect(() => toClockParts('9:05')).toThrow(RangeError);
});

test('every hour is picked at its own place on the face, and 14 degrees either side', () => {
  for (let hour = 1; hour <= 12; hour += 1) {
    expect(hourAtDegrees(degreesAt(degreesOfHour(hour)))).toBe(hour);
    expect(hourAtDegrees(degreesAt(degreesOfHour(hour) - 14))).toBe(hour);
    expect(hourAtDegrees(degreesAt(degreesOfHour(hour) + 14))).toBe(hour);
  }
});

test('every minute is picked at its own place when the field allows every minute', () => {
  for (let minute = 0; minute < 60; minute += 1) {
    expect(minuteAtDegrees(degreesAt(degreesOfMinute(minute)), 1)).toBe(minute);
  }
});

test('the face snaps to 5 and to 15 minutes, and wraps past the hour', () => {
  expect(minuteAtDegrees(degreesOfMinute(32), 5)).toBe(30);
  expect(minuteAtDegrees(degreesOfMinute(33), 5)).toBe(35);
  expect(minuteAtDegrees(degreesOfMinute(58), 5)).toBe(0);
  expect(minuteAtDegrees(degreesOfMinute(22), 15)).toBe(15);
  expect(minuteAtDegrees(degreesOfMinute(23), 15)).toBe(30);
  expect(minuteAtDegrees(degreesOfMinute(53), 15)).toBe(0);
});

test('the centre of the face picks nothing', () => {
  expect(dialDegrees(0, 0)).toBeNull();
  expect(dialDegrees(...pointAt(90, 23))).toBeNull();
  expect(dialDegrees(...pointAt(90, 25))).toBeCloseTo(90);
});

test('a typed minute moves to the nearest allowed one in the same hour', () => {
  expect(nearestMinute(58, 15)).toBe(45);
  expect(nearestMinute(8, 5)).toBe(10);
  expect(nearestMinute(59, 5)).toBe(55);
  expect(nearestMinute(59, 1)).toBe(59);
});

test('a typed hour above 12 is in the afternoon, and 0 is midnight', () => {
  const morning = { hour: 9, minute: 5, meridiem: 'AM' } as const;

  expect(withTypedHour(morning, 18)).toEqual({ hour: 6, minute: 5, meridiem: 'PM' });
  expect(withTypedHour({ ...morning, meridiem: 'PM' }, 0)).toEqual({
    hour: 12,
    minute: 5,
    meridiem: 'AM',
  });
  expect(withTypedHour(morning, 12)).toEqual({ hour: 12, minute: 5, meridiem: 'AM' });
});

test('stepping wraps around, and starts from the allowed minute next to an odd one', () => {
  expect(steppedHour(12, 1)).toBe(1);
  expect(steppedHour(1, -1)).toBe(12);
  expect(steppedMinute(55, 5, 1)).toBe(0);
  expect(steppedMinute(0, 15, -1)).toBe(45);
  expect(steppedMinute(7, 5, 1)).toBe(10);
  expect(steppedMinute(7, 5, -1)).toBe(5);
});

test('the hand turns the short way round', () => {
  expect(turnTheShortWay(330, 30)).toBe(390);
  expect(turnTheShortWay(390, 330)).toBe(330);
  expect(turnTheShortWay(0, 90)).toBe(90);
});

test.each([
  ['13:00', '17:00', '1:00 – 5:00 PM'],
  ['11:30', '13:00', '11:30 AM – 1:00 PM'],
  ['22:00', '02:00', '10:00 PM – 2:00 AM'],
  ['00:00', '12:00', '12:00 AM – 12:00 PM'],
  ['12:00', '12:30', '12:00 – 12:30 PM'],
  ['17:00', '13:00', '5:00 PM – 1:00 PM'],
])('a range from %s to %s reads %s', (startTime, endTime, rangeText) => {
  expect(formatClockRange(startTime, endTime)).toBe(rangeText);
});
