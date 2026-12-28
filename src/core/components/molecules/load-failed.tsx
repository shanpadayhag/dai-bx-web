import { RotateCw } from 'lucide-react';
import type AppError from '@/core/app-error';
import joinClassNames from '@/core/class-names';
import Button from '@/core/components/atoms/button';

type LoadFailedProps = {
  loadError: AppError;
  className?: string;
  onRetry: () => void;
};

const LoadFailed = ({ loadError, className, onRetry }: LoadFailedProps) => (
  <div role="alert" className={joinClassNames('grid justify-items-start gap-2.5', className)}>
    <div className="grid gap-0.5">
      <p className="text-[13px] font-medium text-foreground">{loadError.title}</p>
      <p className="text-[13px] text-muted-foreground">{loadError.description}</p>
    </div>
    <Button variant="secondary" size="sm" onClick={onRetry}>
      <RotateCw />
      Try again
    </Button>
  </div>
);

export default LoadFailed;
