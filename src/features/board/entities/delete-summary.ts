import type { CardKind } from '@/features/board/entities/card-item';

type CardCounts = {
  ownCardCount: number;
  sharedCardCount: number;
};

const countNoun = (count: number, singular: string, plural: string) =>
  `${count} ${count === 1 ? singular : plural}`;

const countCardsByFate = (cards: readonly { kind: CardKind }[]): CardCounts => {
  const ownCardCount = cards.filter((card) => card.kind === 'card').length;
  return { ownCardCount, sharedCardCount: cards.length - ownCardCount };
};

const describeSharedCards = (sharedCardCount: number): string =>
  sharedCardCount === 1
    ? '1 task or group only comes off the board and stays on the Tasks page.'
    : `${sharedCardCount} tasks and groups only come off the board and stay on the Tasks page.`;

const describeBoardDeletion = (
  listCount: number,
  { ownCardCount, sharedCardCount }: CardCounts,
): string => {
  if (listCount === 0) return 'It has no lists.';
  const deletedText = `Its ${countNoun(listCount, 'list', 'lists')} and ${countNoun(ownCardCount, 'card', 'cards')} are deleted with it, along with its properties.`;
  return sharedCardCount === 0
    ? deletedText
    : `${deletedText} ${describeSharedCards(sharedCardCount)}`;
};

const describeListDeletion = ({ ownCardCount, sharedCardCount }: CardCounts): string => {
  if (ownCardCount === 0 && sharedCardCount === 0) return 'It has no cards.';
  if (ownCardCount === 0) return `No card is deleted. ${describeSharedCards(sharedCardCount)}`;
  if (sharedCardCount === 0) {
    return ownCardCount === 1
      ? 'Its 1 card is deleted with it.'
      : `All ${ownCardCount} of its cards are deleted with it.`;
  }
  const deletedText =
    ownCardCount === 1
      ? '1 card of its own is deleted with it.'
      : `${ownCardCount} cards of their own are deleted with it.`;
  return `${deletedText} ${describeSharedCards(sharedCardCount)}`;
};

const describeItemDeletion = (kind: CardKind, stepCount: number): string => {
  if (kind === 'card') return 'Its notes and properties go with it.';
  const stepsText =
    stepCount === 0 ? '' : ` ${countNoun(stepCount, 'step goes', 'steps go')} with it.`;
  return `This deletes the ${kind} and its card.${stepsText}`;
};

const describePropertyUseDeletion = (usingCardCount: number): string => {
  if (usingCardCount === 0) return 'No card uses it.';
  if (usingCardCount === 1) return 'It’s cleared from the 1 card that uses it.';
  return `It’s cleared from the ${usingCardCount} cards that use it.`;
};

export {
  countCardsByFate,
  describeBoardDeletion,
  describeItemDeletion,
  describeListDeletion,
  describePropertyUseDeletion,
};
