import type { ReactNode } from 'react';

type ItemRowProps = {
  label: string;
  htmlFor?: string;
  children: ReactNode;
};

const ItemRow = ({ label, htmlFor, children }: ItemRowProps) => (
  <div className="grid gap-1.5 @md:grid-cols-[minmax(0,7rem)_minmax(0,1fr)] @md:items-center @md:gap-3">
    {htmlFor === undefined ? (
      <p className="text-[13px] text-muted-foreground">{label}</p>
    ) : (
      <label htmlFor={htmlFor} className="text-[13px] text-muted-foreground">
        {label}
      </label>
    )}
    {children}
  </div>
);

export default ItemRow;
