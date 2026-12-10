export const DesignCodePhaseType = {
  MONOFASICA: "MONOFASICA",
  TRIFASICA: "TRIFASICA",
} as const;
export type DesignCodePhaseType =
  (typeof DesignCodePhaseType)[keyof typeof DesignCodePhaseType];

export const DesignCodeSuffixPattern = {
  LETTER_SUFFIX: "LETTER_SUFFIX",
  LETTER_SUFFIX_DASH: "LETTER_SUFFIX_DASH",
  NUMERIC_SUFFIX: "NUMERIC_SUFFIX",
  NUMERIC_SUFFIX_DASH: "NUMERIC_SUFFIX_DASH",
} as const;
export type DesignCodeSuffixPattern =
  (typeof DesignCodeSuffixPattern)[keyof typeof DesignCodeSuffixPattern];

export interface DesignCodePowerLetter {
  id: number;
  phaseType: DesignCodePhaseType;
  powerKvaMin: number;
  powerKvaMax: number;
  letter: string;
}
export interface CreateDesignCodePowerLetterDto {
  phaseType: DesignCodePhaseType;
  powerKvaMin: number;
  powerKvaMax: number;
  letter: string;
}
export type UpdateDesignCodePowerLetterDto =
  Partial<CreateDesignCodePowerLetterDto>;

export interface DesignCodeTensionLetter {
  id: number;
  tensionValueMin: number;
  tensionValueMax: number;
  letter: string;
}
export interface CreateDesignCodeTensionLetterDto {
  tensionValueMin: number;
  tensionValueMax: number;
  letter: string;
}
export type UpdateDesignCodeTensionLetterDto =
  Partial<CreateDesignCodeTensionLetterDto>;

export interface DesignCodeSuffixFormat {
  id: number;
  pattern: DesignCodeSuffixPattern;
  label: string;
  isDefault: boolean;
}
export interface CreateDesignCodeSuffixFormatDto {
  pattern: DesignCodeSuffixPattern;
  label: string;
  isDefault?: boolean;
}
export type UpdateDesignCodeSuffixFormatDto =
  Partial<CreateDesignCodeSuffixFormatDto>;
