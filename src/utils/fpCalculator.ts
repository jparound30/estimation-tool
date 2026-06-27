import type { FPType, FPComplexity, FpWeightTable } from '../types';

export const DEFAULT_FP_WEIGHTS: FpWeightTable = {
  EI:  { Low: 3, Medium: 4,  High: 6  },
  EO:  { Low: 4, Medium: 5,  High: 7  },
  EQ:  { Low: 3, Medium: 4,  High: 6  },
  ILF: { Low: 7, Medium: 10, High: 15 },
  EIF: { Low: 5, Medium: 7,  High: 10 },
};

export function calcFP(
  type: FPType,
  complexity: FPComplexity,
  weights?: FpWeightTable
): number {
  return (weights ?? DEFAULT_FP_WEIGHTS)[type][complexity];
}
