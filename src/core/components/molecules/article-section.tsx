import type { ReactNode } from 'react';

type ArticleSectionProps = {
  title: string;
  children: ReactNode;
};

const ArticleSection = ({ title, children }: ArticleSectionProps) => (
  <section className="grid gap-3">
    <h2 className="text-2xl leading-tight font-medium tracking-[-0.025em] text-foreground">
      {title}
    </h2>
    {children}
  </section>
);

export default ArticleSection;
