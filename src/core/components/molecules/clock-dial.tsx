'use client';

import { Clock, Keyboard } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  degreesOfHour,
  degreesOfMinute,
  dialDegrees,
  fromClockParts,
  hourAtDegrees,
  minuteAtDegrees,
  nearestMinute,
  padTwo,
  steppedHour,
  steppedMinute,
  toClockParts,
  turnTheShortWay,
  withTypedHour,
  type ClockParts,
  type Meridiem,
  type MinuteStep,
} from '@/core/clock-time';

type ClockDialProps = {
  initialTime: string;
  minuteStep?: MinuteStep;
  onAccept: (clockTime: string) => void;
  onCancel: () => void;
};

type DialPart = 'hour' | 'minute' | 'meridiem';
type TypedPart = 'hour' | 'minute';
type TypedTexts = Record<TypedPart, string>;

type DialState = {
  clockParts: ClockParts;
  dialPart: DialPart;
  handTurn: number;
};

const FACE_CENTER = 128;
const NUMBER_RADIUS = 102;
const DRAG_THRESHOLD = 6;
const MERIDIEMS: readonly Meridiem[] = ['AM', 'PM'];
const TYPED_PATTERN = /^\d{0,2}$/;
const TYPED_LIMITS: Record<TypedPart, number> = { hour: 23, minute: 59 };
const LIMIT_MESSAGES: Record<TypedPart, string> = {
  hour: 'Hours go up to 12, or 23 in 24-hour time',
  minute: 'Minutes go up to 59',
};
const LARGEST_HOUR_WITH_SECOND_DIGIT = 2;
const FACE_POSITIONS = Array.from({ length: 12 }, (_, positionIndex) => {
  const radians = (positionIndex * Math.PI) / 6;
  return {
    positionIndex,
    x: Number((FACE_CENTER + NUMBER_RADIUS * Math.sin(radians)).toFixed(1)),
    y: Number((FACE_CENTER - NUMBER_RADIUS * Math.cos(radians)).toFixed(1)),
  };
});

const digitBoxClassName =
  'h-[92px] w-0 min-w-0 flex-1 rounded-xl border-2 p-0 text-center text-[52px] leading-none font-normal tabular-nums';
const footerButtonClassName =
  'h-11 rounded-[10px] px-4 text-sm font-medium text-primary transition-colors duration-150 hover:bg-surface-strong active:bg-surface-strong';

const handDegrees = (clockParts: ClockParts, dialPart: DialPart): number =>
  dialPart === 'hour' ? degreesOfHour(clockParts.hour) : degreesOfMinute(clockParts.minute);

const paddedTexts = (clockParts: ClockParts): TypedTexts => ({
  hour: padTwo(clockParts.hour),
  minute: padTwo(clockParts.minute),
});

const withTypedText = (
  clockParts: ClockParts,
  typedPart: TypedPart,
  typedText: string,
  minuteStep: MinuteStep,
): ClockParts => {
  if (typedText === '') return clockParts;
  const typedNumber = Number(typedText);
  if (typedPart === 'hour') return withTypedHour(clockParts, typedNumber);
  if (typedNumber === clockParts.minute) return clockParts;
  return { ...clockParts, minute: nearestMinute(typedNumber, minuteStep) };
};

const hasShortcutModifier = (keyEvent: KeyboardEvent): boolean =>
  keyEvent.ctrlKey || keyEvent.metaKey || keyEvent.altKey;

const ClockDial = ({ initialTime, minuteStep = 5, onAccept, onCancel }: ClockDialProps) => {
  const [dial, setDial] = useState<DialState>(() => {
    const clockParts = toClockParts(initialTime);
    return { clockParts, dialPart: 'hour', handTurn: handDegrees(clockParts, 'hour') };
  });
  const [isTyping, setIsTyping] = useState(false);
  const [typedTexts, setTypedTexts] = useState<TypedTexts>({ hour: '', minute: '' });
  const [firstTypedPart, setFirstTypedPart] = useState<TypedPart>('hour');
  const [limitMessage, setLimitMessage] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const pressPointRef = useRef<{ x: number; y: number } | null>(null);
  const hourBoxRef = useRef<HTMLButtonElement>(null);
  const minuteInputRef = useRef<HTMLInputElement>(null);
  const meridiemRefs = useRef(new Map<Meridiem, HTMLButtonElement>());

  const { clockParts, dialPart, handTurn } = dial;
  const facePart = dialPart === 'hour' ? 'hour' : 'minute';
  const pickedPosition = facePart === 'hour' ? clockParts.hour % 12 : clockParts.minute / 5;

  useEffect(() => {
    hourBoxRef.current?.focus({ preventScroll: true });
  }, []);

  const updateDial = (
    changeParts: (currentParts: ClockParts) => ClockParts,
    nextDialPart?: DialPart,
  ) =>
    setDial((currentDial) => {
      const changedParts = changeParts(currentDial.clockParts);
      const changedDialPart = nextDialPart ?? currentDial.dialPart;
      return {
        clockParts: changedParts,
        dialPart: changedDialPart,
        handTurn: turnTheShortWay(currentDial.handTurn, handDegrees(changedParts, changedDialPart)),
      };
    });

  const showPart = (nextDialPart: DialPart) =>
    updateDial((currentParts) => currentParts, nextDialPart);

  const chooseMeridiem = (meridiem: Meridiem) =>
    updateDial((currentParts) => ({ ...currentParts, meridiem }));

  const pickFromFace = (pointerEvent: PointerEvent<SVGSVGElement>, isTap: boolean): boolean => {
    const faceBox = pointerEvent.currentTarget.getBoundingClientRect();
    const degrees = dialDegrees(
      pointerEvent.clientX - faceBox.left - faceBox.width / 2,
      pointerEvent.clientY - faceBox.top - faceBox.height / 2,
    );
    if (degrees === null) return false;
    const faceMinuteStep: MinuteStep = isTap && minuteStep < 5 ? 5 : minuteStep;
    updateDial(
      (currentParts) =>
        facePart === 'hour'
          ? { ...currentParts, hour: hourAtDegrees(degrees) }
          : { ...currentParts, minute: minuteAtDegrees(degrees, faceMinuteStep) },
      facePart,
    );
    return true;
  };

  const handleFacePress = (pointerEvent: PointerEvent<SVGSVGElement>) => {
    if (!pickFromFace(pointerEvent, true)) return;
    pressPointRef.current = { x: pointerEvent.clientX, y: pointerEvent.clientY };
    pointerEvent.currentTarget.setPointerCapture?.(pointerEvent.pointerId);
  };

  const handleFaceMove = (pointerEvent: PointerEvent<SVGSVGElement>) => {
    const pressPoint = pressPointRef.current;
    if (pressPoint === null) return;
    const movedDistance = Math.hypot(
      pointerEvent.clientX - pressPoint.x,
      pointerEvent.clientY - pressPoint.y,
    );
    if (!isDragging && movedDistance < DRAG_THRESHOLD) return;
    setIsDragging(true);
    pickFromFace(pointerEvent, false);
  };

  const handleFaceRelease = () => {
    if (pressPointRef.current === null) return;
    pressPointRef.current = null;
    setIsDragging(false);
    showPart(facePart === 'hour' ? 'minute' : 'meridiem');
  };

  const handleFaceCancel = () => {
    pressPointRef.current = null;
    setIsDragging(false);
  };

  const settleTyped = (typedPart: TypedPart, typedText: string) => {
    const settledParts = withTypedText(clockParts, typedPart, typedText, minuteStep);
    updateDial((currentParts) => withTypedText(currentParts, typedPart, typedText, minuteStep));
    setTypedTexts((currentTexts) => ({
      ...currentTexts,
      [typedPart]: paddedTexts(settledParts)[typedPart],
    }));
    setLimitMessage('');
  };

  const handleTyped = (typedPart: TypedPart, changeEvent: ChangeEvent<HTMLInputElement>) => {
    const typedInput = changeEvent.currentTarget;
    const typedText = typedInput.value;
    if (!TYPED_PATTERN.test(typedText) || Number(typedText) > TYPED_LIMITS[typedPart]) {
      const keptText = typedTexts[typedPart];
      typedInput.value = keptText;
      if (keptText.length === 2) typedInput.select();
      setLimitMessage(/^\d*$/.test(typedText) ? LIMIT_MESSAGES[typedPart] : 'Numbers only');
      return;
    }
    setTypedTexts((currentTexts) => ({ ...currentTexts, [typedPart]: typedText }));
    setLimitMessage('');
    const isHourComplete =
      typedText.length === 2 || Number(typedText) > LARGEST_HOUR_WITH_SECOND_DIGIT;
    if (typedPart === 'hour' && isHourComplete) minuteInputRef.current?.focus();
  };

  const startTyping = (typedPart: TypedPart, firstDigit?: string) => {
    const startingTexts = paddedTexts(clockParts);
    const isHourComplete =
      typedPart === 'hour' &&
      firstDigit !== undefined &&
      Number(firstDigit) > LARGEST_HOUR_WITH_SECOND_DIGIT;
    setLimitMessage('');
    setIsTyping(true);
    if (isHourComplete) {
      const typedParts = withTypedHour(clockParts, Number(firstDigit));
      updateDial(() => typedParts, 'minute');
      setTypedTexts(paddedTexts(typedParts));
      setFirstTypedPart('minute');
      return;
    }
    setTypedTexts(
      firstDigit === undefined ? startingTexts : { ...startingTexts, [typedPart]: firstDigit },
    );
    setFirstTypedPart(typedPart);
    showPart(typedPart);
  };

  const settledClockParts = (): ClockParts =>
    isTyping
      ? withTypedText(
          withTypedText(clockParts, 'hour', typedTexts.hour, minuteStep),
          'minute',
          typedTexts.minute,
          minuteStep,
        )
      : clockParts;

  const handleAccept = () => onAccept(fromClockParts(settledClockParts()));

  const handleSwitchInput = () => {
    if (!isTyping) {
      startTyping(facePart);
      return;
    }
    const settledParts = settledClockParts();
    updateDial(() => settledParts, 'hour');
    setIsTyping(false);
  };

  const handleBoxKey = (typedPart: TypedPart, keyEvent: KeyboardEvent) => {
    if (hasShortcutModifier(keyEvent)) return;
    if (/^\d$/.test(keyEvent.key)) {
      keyEvent.preventDefault();
      startTyping(typedPart, keyEvent.key);
      return;
    }
    if (keyEvent.key !== 'ArrowUp' && keyEvent.key !== 'ArrowDown') return;
    keyEvent.preventDefault();
    const direction = keyEvent.key === 'ArrowUp' ? 1 : -1;
    updateDial(
      (currentParts) =>
        typedPart === 'hour'
          ? { ...currentParts, hour: steppedHour(currentParts.hour, direction) }
          : { ...currentParts, minute: steppedMinute(currentParts.minute, minuteStep, direction) },
      typedPart,
    );
  };

  const handleTypedKey = (typedPart: TypedPart, keyEvent: KeyboardEvent) => {
    if (keyEvent.key !== 'ArrowUp' && keyEvent.key !== 'ArrowDown') return;
    keyEvent.preventDefault();
    const direction = keyEvent.key === 'ArrowUp' ? 1 : -1;
    const currentParts = settledClockParts();
    const steppedParts =
      typedPart === 'hour'
        ? { ...currentParts, hour: steppedHour(currentParts.hour, direction) }
        : { ...currentParts, minute: steppedMinute(currentParts.minute, minuteStep, direction) };
    updateDial(() => steppedParts);
    setTypedTexts(paddedTexts(steppedParts));
    setLimitMessage('');
  };

  const handleMeridiemKey = (keyEvent: KeyboardEvent) => {
    if (!keyEvent.key.startsWith('Arrow')) return;
    keyEvent.preventDefault();
    const otherMeridiem = clockParts.meridiem === 'AM' ? 'PM' : 'AM';
    chooseMeridiem(otherMeridiem);
    meridiemRefs.current.get(otherMeridiem)?.focus();
  };

  const handleDialKey = (keyEvent: KeyboardEvent<HTMLDivElement>) => {
    if (keyEvent.key === 'Escape') {
      keyEvent.preventDefault();
      keyEvent.stopPropagation();
      onCancel();
      return;
    }
    if (hasShortcutModifier(keyEvent)) return;
    const isOnFooter =
      keyEvent.target instanceof Element && keyEvent.target.closest('[data-clock-footer]') !== null;
    if (keyEvent.key === 'Enter' && !isOnFooter) {
      keyEvent.preventDefault();
      handleAccept();
      return;
    }
    if (/^[ap]$/i.test(keyEvent.key)) {
      keyEvent.preventDefault();
      chooseMeridiem(keyEvent.key.toLowerCase() === 'a' ? 'AM' : 'PM');
    }
  };

  const digitBox = (typedPart: TypedPart) => {
    const isCurrentPart = dialPart === typedPart;
    const partLabel = typedPart === 'hour' ? 'Hour' : 'Minute';
    const toneClassName = isCurrentPart
      ? 'bg-primary-soft text-primary-soft-foreground'
      : 'bg-surface-strong text-foreground hover:border-border-strong';
    if (isTyping) {
      return (
        <input
          ref={typedPart === 'minute' ? minuteInputRef : undefined}
          aria-label={partLabel}
          inputMode="numeric"
          autoComplete="off"
          autoFocus={firstTypedPart === typedPart}
          value={typedTexts[typedPart]}
          onFocus={(focusEvent) => {
            showPart(typedPart);
            if (focusEvent.currentTarget.value.length === 2) focusEvent.currentTarget.select();
          }}
          onChange={(changeEvent) => handleTyped(typedPart, changeEvent)}
          onBlur={(blurEvent) => settleTyped(typedPart, blurEvent.currentTarget.value)}
          onKeyDown={(keyEvent) => handleTypedKey(typedPart, keyEvent)}
          className={`${digitBoxClassName} ${toneClassName} border-transparent focus:border-primary focus:outline-none`}
        />
      );
    }
    return (
      <button
        ref={typedPart === 'hour' ? hourBoxRef : undefined}
        type="button"
        aria-label={
          typedPart === 'hour' ? `Hour, ${clockParts.hour}` : `Minute, ${padTwo(clockParts.minute)}`
        }
        aria-current={isCurrentPart ? 'true' : undefined}
        onClick={() => showPart(typedPart)}
        onKeyDown={(keyEvent) => handleBoxKey(typedPart, keyEvent)}
        className={`${digitBoxClassName} ${toneClassName} border-transparent`}
      >
        {padTwo(clockParts[typedPart])}
      </button>
    );
  };

  return (
    <div onKeyDown={handleDialKey} className="grid px-[19px] pt-4 pb-3">
      <p className="mb-3 text-[13px] text-muted-foreground">
        {isTyping ? 'Enter time' : 'Select time'}
      </p>
      <div className="flex h-[92px] items-stretch">
        {digitBox('hour')}
        <span aria-hidden="true" className="grid w-[22px] place-content-center gap-3">
          <span className="size-1.5 rounded-full bg-foreground" />
          <span className="size-1.5 rounded-full bg-foreground" />
        </span>
        {digitBox('minute')}
        <div
          role="radiogroup"
          aria-label="AM or PM"
          onKeyDown={handleMeridiemKey}
          className={`ml-2.5 flex w-[54px] flex-col overflow-hidden rounded-xl border ${dialPart === 'meridiem' ? 'border-primary ring-1 ring-primary' : 'border-border-strong'}`}
        >
          {MERIDIEMS.map((meridiem) => {
            const isChosen = clockParts.meridiem === meridiem;
            return (
              <button
                key={meridiem}
                ref={(meridiemButton) => {
                  if (meridiemButton === null) meridiemRefs.current.delete(meridiem);
                  else meridiemRefs.current.set(meridiem, meridiemButton);
                }}
                type="button"
                role="radio"
                aria-checked={isChosen}
                tabIndex={isChosen ? 0 : -1}
                onClick={() => chooseMeridiem(meridiem)}
                className={`flex-1 text-[15px] font-medium not-first:border-t not-first:border-border-strong focus-visible:rounded-none focus-visible:outline-offset-[-3px] ${isChosen ? 'bg-primary-soft text-primary-soft-foreground' : 'text-muted-foreground hover:bg-surface-strong'}`}
              >
                {meridiem}
              </button>
            );
          })}
        </div>
      </div>
      {isTyping ? (
        <p aria-live="polite" className="mt-1.5 mb-1 min-h-5 text-[13px] text-muted-foreground">
          {limitMessage}
        </p>
      ) : (
        <svg
          data-clock-face=""
          aria-hidden="true"
          viewBox="0 0 256 256"
          onPointerDown={handleFacePress}
          onPointerMove={handleFaceMove}
          onPointerUp={handleFaceRelease}
          onPointerCancel={handleFaceCancel}
          className="mx-auto mt-5 mb-3 aspect-square w-full max-w-64 cursor-pointer touch-none rounded-full bg-surface-strong select-none"
        >
          <g
            className={
              isDragging ? undefined : 'transition-transform duration-[180ms] ease-out-expo'
            }
            style={{ transform: `rotate(${handTurn}deg)`, transformOrigin: '128px 128px' }}
          >
            <line x1="128" y1="128" x2="128" y2="46" strokeWidth="2" className="stroke-primary" />
            <circle cx="128" cy="26" r="22" className="fill-primary" />
            {Number.isInteger(pickedPosition) ? null : (
              <circle cx="128" cy="26" r="2.5" className="fill-primary-foreground" />
            )}
          </g>
          <circle cx="128" cy="128" r="4" className="fill-primary" />
          <g key={facePart} className="animate-fade-in">
            {FACE_POSITIONS.map(({ positionIndex, x, y }) => (
              <text
                key={positionIndex}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                className={`pointer-events-none text-base tabular-nums ${positionIndex === pickedPosition ? 'fill-primary-foreground font-medium' : 'fill-foreground'}`}
              >
                {facePart === 'hour' ? positionIndex || 12 : padTwo(positionIndex * 5)}
              </text>
            ))}
          </g>
        </svg>
      )}
      <div data-clock-footer="" className="flex items-center gap-1">
        <button
          type="button"
          aria-label={isTyping ? 'Use the clock instead' : 'Type the time instead'}
          onClick={handleSwitchInput}
          className="mr-auto -ml-2.5 inline-flex size-11 items-center justify-center rounded-[10px] text-muted-foreground transition-colors duration-150 hover:bg-surface-strong active:bg-surface-strong [&_svg]:size-[22px]"
        >
          {isTyping ? <Clock /> : <Keyboard />}
        </button>
        <button type="button" onClick={onCancel} className={footerButtonClassName}>
          Cancel
        </button>
        <button type="button" onClick={handleAccept} className={footerButtonClassName}>
          OK
        </button>
      </div>
    </div>
  );
};

export default ClockDial;
