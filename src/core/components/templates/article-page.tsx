import type { ReactNode } from 'react';

type ArticlePageProps = {
  title: string;
  summary: string;
  updatedOn: string;
  children: ReactNode;
};

const ArticlePage = ({ title, summary, updatedOn, children }: ArticlePageProps) => (
  <article className="mx-auto max-w-3xl px-4 pt-20 pb-24 leading-relaxed break-words sm:pt-28 [&_section_a]:font-medium [&_section_a]:text-primary [&_section_a]:underline [&_section_a]:underline-offset-4">
    <header className="grid gap-4 pb-12">
      <h1 className="text-5xl leading-none font-medium tracking-[-0.04em] text-foreground sm:text-6xl">
        {title}
      </h1>
      <p className="max-w-[52ch] text-[17px] text-muted-foreground">{summary}</p>
      <p className="text-sm text-muted-foreground">Last changed on {updatedOn}</p>
    </header>
    <div className="grid gap-12">{children}</div>
  </article>
);

export default ArticlePage;
