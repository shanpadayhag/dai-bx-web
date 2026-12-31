export type ScriptPosition = {
  file: string;
  line: number;
  column: number;
};

type CrashReport = {
  kind: string;
  page: string;
  version: string;
  frames: ScriptPosition[];
};

export default CrashReport;
