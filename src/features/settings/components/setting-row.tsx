import type { ReactNode } from 'react';

type SettingRowProps = {
  title: ReactNode;
  description: string;
  control: ReactNode;
};

const SettingRow = ({ title, description, control }: SettingRowProps) => (
  <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
    <div className="grid min-w-0 flex-1 basis-44 gap-0.5">
      <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
        {title}
      </div>
      <p className="text-[13px] text-muted-foreground">{description}</p>
    </div>
    <div className="max-w-full shrink-0 pt-0.5">{control}</div>
  </div>
);

export default SettingRow;
