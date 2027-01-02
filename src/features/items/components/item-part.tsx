import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';

type ItemPartProps = {
  title: string;
  closedLine?: string;
  onOpen?: () => void;
  children: ReactNode;
};

const ItemPart = ({ title, closedLine, onOpen, children }: ItemPartProps) => (
  <details
    className="group/part"
    onToggle={(toggleEvent) => {
      if (toggleEvent.target === toggleEvent.currentTarget && toggleEvent.currentTarget.open) {
        onOpen?.();
      }
    }}
  >
    <summary className="grid min-h-11 cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)] items-center gap-x-1.5 rounded-lg py-2.5 focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
      <ChevronRight
        aria-hidden="true"
        className="-ml-0.5 size-4 text-muted-foreground transition-transform duration-150 group-open/part:rotate-90 motion-reduce:transition-none"
      />
      <span className="text-[13px] font-semibold text-foreground">{title}</span>
      {closedLine === undefined ? null : (
        <span className="col-start-2 text-xs text-pretty wrap-anywhere text-muted-foreground group-open/part:hidden">
          {closedLine}
        </span>
      )}
    </summary>
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 pt-1 pb-5">{children}</div>
  </details>
);

export default ItemPart;
