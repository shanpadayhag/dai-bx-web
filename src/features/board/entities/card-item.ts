type CardKind = 'card' | 'task' | 'group';

type CardItem = {
  kind: CardKind;
  taskId: string | null;
  groupId: string | null;
  groupName: string | null;
  isDone: boolean;
};

const CARD_ON_ITS_OWN: CardItem = {
  kind: 'card',
  taskId: null,
  groupId: null,
  groupName: null,
  isDone: false,
};

export type { CardKind };
export { CARD_ON_ITS_OWN };
export default CardItem;
