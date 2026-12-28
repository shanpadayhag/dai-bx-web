'use client';

import NewTaskButton from '@/core/components/molecules/new-task-button';
import openQuickAdd from '@/features/tasks/events/open-quick-add';

const QuickAddButton = () => <NewTaskButton onPress={openQuickAdd} />;

export default QuickAddButton;
