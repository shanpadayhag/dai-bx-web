import type Board from '@/features/board/entities/board';
import type { NextMoveRecord } from '@/features/board/entities/card-schedule-record';
import type CardItem from '@/features/board/entities/card-item';
import type CardPropertyValue from '@/features/board/entities/card-property-value';
import type ListAutomations from '@/features/board/entities/list-automations';
import type MoveEffects from '@/features/board/entities/move-effects';
import type BoardPropertyKind from '@/features/board/enums/board-property-kind';

export type BoardListRecord = ListAutomations & {
  id: string;
  name: string;
  position: number;
  archiveAfter: string | null;
};

export type BoardCardRecord = CardItem & {
  id: string;
  listId: string;
  position: number;
  title: string;
  dueDate: string | null;
  dueTime: string | null;
  values: CardPropertyValue[];
  linkedTaskCount: number;
  doneLinkedTaskCount: number;
  nextMove: NextMoveRecord | null;
};

export type PropertyOptionRecord = {
  id: string;
  name: string;
  color: string | null;
  position: number;
};

export type BoardPropertyRecord = {
  id: string;
  name: string;
  kind: BoardPropertyKind;
  position: number;
  options: PropertyOptionRecord[];
};

type BoardRecord = {
  board: Board;
  lists: BoardListRecord[];
  cards: BoardCardRecord[];
  properties: BoardPropertyRecord[];
  recheckAt: string | null;
};

export type MovedCardRecord = BoardRecord & { moveEffects: MoveEffects | null };

export default BoardRecord;
