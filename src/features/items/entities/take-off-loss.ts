import type CardDetailRecord from '@/features/board/entities/card-detail-record';

const NEW_CARD_NOTES = '## Outcome\n\n## Context\n\n## Open questions\n\n## Done when\n';

const joinWords = (words: readonly string[]): string =>
  words.length < 2
    ? words.join('')
    : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1] ?? ''}`;

const describeTakeOffLoss = ({
  card,
  notes,
  schedules,
}: Pick<CardDetailRecord, 'card' | 'notes' | 'schedules'>): string | null => {
  const hasOwnNotes = notes.trim() !== '' && notes.trim() !== NEW_CARD_NOTES.trim();
  const lostParts = [
    ...(hasOwnNotes ? ['notes'] : []),
    ...(card.values.length > 0 ? ['properties'] : []),
    ...(schedules.length === 0
      ? []
      : [schedules.length === 1 ? 'schedule' : `${schedules.length} schedules`]),
  ];
  if (lostParts.length === 0) return null;
  const keptKind = card.kind === 'group' ? 'group and its tasks stay' : 'task stays';
  return `Its ${joinWords(lostParts)} will be lost. The ${keptKind} on the Tasks page.`;
};

export { NEW_CARD_NOTES };
export default describeTakeOffLoss;
