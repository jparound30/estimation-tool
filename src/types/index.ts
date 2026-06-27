export type Task = {
  id: string;
  name: string;
  role: string;
  hours: number;
  note: string;
};

export type Feature = {
  id: string;
  name: string;
  tasks: Task[];
};

export type WorkloadProject = {
  id: string;
  type: 'workload';
  name: string;
  description: string;
  hourlyRates: Record<string, number>;
  features: Feature[];
  createdAt: string;
};

export type FPType = 'EI' | 'EO' | 'EQ' | 'ILF' | 'EIF';
export type FPComplexity = 'Low' | 'Medium' | 'High';
export type FpWeightTable = Record<FPType, Record<FPComplexity, number>>;

export type DevPattern = '新規開発' | '改良開発' | '再開発';
export type StatType = 'P25' | '中央' | 'P75' | '平均';
export type PhaseName = '基本設計' | '詳細設計' | '製作' | '結合テスト' | '総合テスト';
export type PhaseRatios = Record<PhaseName, number>;

export type FPItem = {
  id: string;
  name: string;
  type: FPType;
  complexity: FPComplexity;
  note: string;
};

export type FPProject = {
  id: string;
  type: 'fp';
  name: string;
  description: string;
  productivityFactor: number;
  hourlyRate: number;
  fpWeights: FpWeightTable;
  devPattern: DevPattern;
  statType: StatType;
  phaseRates: Record<PhaseName, number>;
  managementRatio: number;
  managementHourlyRate: number;
  items: FPItem[];
  createdAt: string;
};

export type Project = WorkloadProject | FPProject;
