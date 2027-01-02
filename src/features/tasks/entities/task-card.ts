type TaskCard = {
  id: string;
  title: string;
  boardId: string;
  boardName: string;
  listId: string | null;
  listName: string | null;
  isArchived: boolean;
};

const taskCardPath = ({
  id,
  boardId,
  isArchived,
}: Pick<TaskCard, 'id' | 'boardId' | 'isArchived'>) =>
  `/board?board=${boardId}&${isArchived ? 'archived-card' : 'card'}=${id}`;

export { taskCardPath };
export default TaskCard;
