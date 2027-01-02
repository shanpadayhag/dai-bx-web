import type { GroupCard } from '@/features/tasks/entities/task-group';
import { formatDue } from '@/features/tasks/entities/task-planning';

const ARCHIVED_PLACE_NAME = 'Archived';

const describeGroupCard = ({ listName, due }: GroupCard, todayDate: string): string => {
  const placeName = listName ?? ARCHIVED_PLACE_NAME;
  return due === null ? placeName : `${placeName} · Due ${formatDue(due, todayDate)}`;
};

export { ARCHIVED_PLACE_NAME };
export default describeGroupCard;
