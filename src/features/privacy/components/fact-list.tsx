import type { ReactNode } from 'react';

type Fact = {
  key: string;
  term: ReactNode;
  detail: string;
  durationLabel: string;
  duration: string;
};

type FactListProps = {
  facts: readonly Fact[];
};

const FactList = ({ facts }: FactListProps) => (
  <dl className="grid border-b border-border">
    {facts.map((fact) => (
      <div
        key={fact.key}
        className="grid gap-x-10 gap-y-2 border-t border-border py-5 sm:grid-cols-2"
      >
        <dt className="min-w-0 font-medium text-foreground">{fact.term}</dt>
        <dd className="grid min-w-0 content-start gap-1 text-[15px] text-muted-foreground">
          <span>{fact.detail}.</span>
          <span>
            <strong className="font-medium text-foreground">{fact.durationLabel}:</strong>{' '}
            {fact.duration}.
          </span>
        </dd>
      </div>
    ))}
  </dl>
);

export default FactList;
