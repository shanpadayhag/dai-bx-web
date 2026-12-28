import { WifiOff } from 'lucide-react';
import Button from '@/core/components/atoms/button';
import EmptyState from '@/core/components/molecules/empty-state';
import type AppError from '@/core/app-error';

type SessionCheckScreenProps = {
  sessionCheckError: AppError;
  onRetry: () => void;
};

const SessionCheckScreen = ({ sessionCheckError, onRetry }: SessionCheckScreenProps) => (
  <div className="grid min-h-dvh place-items-center bg-surface px-4">
    <EmptyState
      icon={<WifiOff />}
      title={sessionCheckError.title}
      description={`DaiBX couldn't check your session: ${sessionCheckError.description}.`}
      action={
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      }
    />
  </div>
);

export default SessionCheckScreen;
