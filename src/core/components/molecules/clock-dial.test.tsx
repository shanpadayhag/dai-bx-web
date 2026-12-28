import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import type { MinuteStep } from '@/core/clock-time';
import ClockDial from '@/core/components/molecules/clock-dial';

const FACE_SIZE = 256;

beforeEach(() => {
  vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, FACE_SIZE, FACE_SIZE),
  );
});

const openDial = (initialTime = '09:00', minuteStep: MinuteStep = 1) => {
  const user = userEvent.setup();
  const onAccept = vi.fn();
  const onCancel = vi.fn();
  const { container } = render(
    <ClockDial
      initialTime={initialTime}
      minuteStep={minuteStep}
      onAccept={onAccept}
      onCancel={onCancel}
    />,
  );
  const face = container.querySelector('[data-clock-face]');
  if (face === null) throw new Error('the clock has no face');
  const pointAt = (degrees: number, distance = 100) => {
    const radians = (degrees * Math.PI) / 180;
    return {
      pointerId: 1,
      clientX: FACE_SIZE / 2 + distance * Math.sin(radians),
      clientY: FACE_SIZE / 2 - distance * Math.cos(radians),
    };
  };
  const tapFace = (degrees: number, distance?: number) => {
    fireEvent.pointerDown(face, pointAt(degrees, distance));
    fireEvent.pointerUp(face, pointAt(degrees, distance));
  };
  const dragFace = (fromDegrees: number, toDegrees: number) => {
    fireEvent.pointerDown(face, pointAt(fromDegrees));
    fireEvent.pointerMove(face, pointAt(toDegrees));
    fireEvent.pointerUp(face, pointAt(toDegrees));
  };
  return { user, onAccept, onCancel, tapFace, dragFace };
};

const pressOk = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'OK' }));

test('6:30 PM is picked with 6, 30, PM and OK', async () => {
  const { user, onAccept, tapFace } = openDial();

  tapFace(180);
  tapFace(180);
  await user.click(screen.getByRole('radio', { name: 'PM' }));
  expect(onAccept).not.toHaveBeenCalled();
  await pressOk(user);

  expect(onAccept).toHaveBeenCalledExactlyOnceWith('18:30');
});

test('the hour has the focus first, and the clock asks for the minute after the hour', () => {
  const { tapFace } = openDial();

  expect(screen.getByRole('button', { name: 'Hour, 9' })).toHaveFocus();
  expect(screen.getByRole('button', { name: 'Hour, 9' })).toHaveAttribute('aria-current', 'true');
  tapFace(90);

  expect(screen.getByRole('button', { name: 'Hour, 3' })).not.toHaveAttribute('aria-current');
  expect(screen.getByRole('button', { name: 'Minute, 00' })).toHaveAttribute(
    'aria-current',
    'true',
  );
});

test('tapping takes the nearest 5 minutes, and dragging takes any minute', async () => {
  const { user, onAccept, tapFace, dragFace } = openDial();

  await user.click(screen.getByRole('button', { name: 'Minute, 00' }));
  tapFace(44);
  expect(screen.getByRole('button', { name: 'Minute, 05' })).toBeInTheDocument();
  dragFace(44, 222);
  await pressOk(user);

  expect(onAccept).toHaveBeenCalledWith('09:37');
});

test('a 15-minute field only takes quarters from the face', async () => {
  const { user, tapFace, dragFace } = openDial('09:00', 15);

  await user.click(screen.getByRole('button', { name: 'Minute, 00' }));
  tapFace(120);
  expect(screen.getByRole('button', { name: 'Minute, 15' })).toBeInTheDocument();
  dragFace(120, 200);

  expect(screen.getByRole('button', { name: 'Minute, 30' })).toBeInTheDocument();
});

test('the centre of the face changes nothing and stays on the hour', () => {
  const { tapFace } = openDial();

  tapFace(90, 10);

  expect(screen.getByRole('button', { name: 'Hour, 9' })).toHaveAttribute('aria-current', 'true');
});

test('typing 1830 means 6:30 PM', async () => {
  const { user, onAccept } = openDial();

  await user.keyboard('1830');
  expect(screen.getByRole('textbox', { name: 'Hour' })).toHaveValue('06');
  expect(screen.getByRole('radio', { name: 'PM' })).toBeChecked();
  await user.keyboard('{Enter}');

  expect(onAccept).toHaveBeenCalledExactlyOnceWith('18:30');
});

test('an hour above 23 and a minute above 59 never go in, and the limit is said', async () => {
  const { user, onAccept } = openDial();
  await user.click(screen.getByRole('button', { name: 'Type the time instead' }));

  await user.keyboard('2');
  await user.keyboard('5');
  expect(screen.getByRole('textbox', { name: 'Hour' })).toHaveValue('2');
  expect(screen.getByText('Hours go up to 12, or 23 in 24-hour time')).toBeInTheDocument();
  await user.click(screen.getByRole('textbox', { name: 'Minute' }));
  await user.keyboard('60');
  expect(screen.getByRole('textbox', { name: 'Minute' })).toHaveValue('6');
  expect(screen.getByText('Minutes go up to 59')).toBeInTheDocument();
  await pressOk(user);

  expect(onAccept).toHaveBeenCalledWith('02:06');
});

test('pasted text that is not a time is refused', async () => {
  const { user } = openDial();
  await user.click(screen.getByRole('button', { name: 'Type the time instead' }));

  await user.paste('99');
  expect(screen.getByRole('textbox', { name: 'Hour' })).toHaveValue('09');
  await user.paste('x4');

  expect(screen.getByRole('textbox', { name: 'Hour' })).toHaveValue('09');
  expect(screen.getByText('Numbers only')).toBeInTheDocument();
});

test('an emptied box goes back to its last number', async () => {
  const { user, onAccept } = openDial('09:20');
  await user.click(screen.getByRole('button', { name: 'Type the time instead' }));

  await user.clear(screen.getByRole('textbox', { name: 'Minute' }));
  await user.tab();
  expect(screen.getByRole('textbox', { name: 'Minute' })).toHaveValue('20');
  await user.clear(screen.getByRole('textbox', { name: 'Hour' }));
  await user.keyboard('{Enter}');

  expect(onAccept).toHaveBeenCalledExactlyOnceWith('09:20');
});

test('a typed 58 in a 15-minute field becomes 45', async () => {
  const { user, onAccept } = openDial('09:00', 15);
  await user.click(screen.getByRole('button', { name: 'Type the time instead' }));

  await user.click(screen.getByRole('textbox', { name: 'Minute' }));
  await user.keyboard('58');
  await user.tab();
  expect(screen.getByRole('textbox', { name: 'Minute' })).toHaveValue('45');
  await pressOk(user);

  expect(onAccept).toHaveBeenCalledWith('09:45');
});

test('a stored 9:07 survives in a 5-minute field, on the clock and while typing', async () => {
  const { user, onAccept } = openDial('09:07', 5);

  await pressOk(user);
  await user.click(screen.getByRole('button', { name: 'Type the time instead' }));
  await pressOk(user);

  expect(onAccept.mock.calls).toEqual([['09:07'], ['09:07']]);
});

test('the arrows step the hour and minute, and A and P choose the half of the day', async () => {
  const { user, onAccept } = openDial('12:55', 5);

  await user.keyboard('{ArrowUp}');
  await user.click(screen.getByRole('button', { name: 'Minute, 55' }));
  await user.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}');
  await user.keyboard('a');
  expect(screen.getByRole('radio', { name: 'AM' })).toBeChecked();
  await user.keyboard('p');
  await user.keyboard('{Enter}');

  expect(onAccept).toHaveBeenCalledExactlyOnceWith('13:00');
});

test('the arrow keys move between AM and PM', async () => {
  const { user } = openDial();

  await user.click(screen.getByRole('radio', { name: 'AM' }));
  await user.keyboard('{ArrowDown}');

  expect(screen.getByRole('radio', { name: 'PM' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'PM' })).toHaveFocus();
});

test('Cancel and Esc give the time back untouched', async () => {
  const { user, onAccept, onCancel, tapFace } = openDial();

  tapFace(90);
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  await user.click(screen.getByRole('button', { name: 'Type the time instead' }));
  await user.keyboard('{Escape}');

  expect(onCancel).toHaveBeenCalledTimes(2);
  expect(onAccept).not.toHaveBeenCalled();
});

test('the clock comes back with what was typed', async () => {
  const { user } = openDial();

  await user.keyboard('4');
  await user.keyboard('20');
  await user.click(screen.getByRole('button', { name: 'Use the clock instead' }));

  expect(screen.getByRole('button', { name: 'Hour, 4' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Minute, 20' })).toBeInTheDocument();
});
