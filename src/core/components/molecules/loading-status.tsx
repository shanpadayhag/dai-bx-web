import type { ReactNode } from 'react';

type LoadingStatusProps = {
  label: string;
  className?: string;
  children: ReactNode;
};

const LoadingStatus = ({ label, className, children }: LoadingStatusProps) => (
  <div role="status" className={className}>
    <span className="sr-only">{label}</span>
    {children}
  </div>
);

export default LoadingStatus;
