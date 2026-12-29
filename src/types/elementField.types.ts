import type {
  ElementFieldDefinition,
  FieldProblem,
} from '@/utils/elementFieldRules';

export type {
  ElementFieldDefinition,
  ElementFieldType,
  FieldProblem,
  NumberValidations,
  SelectOption,
  SelectValueType,
  StringValidations,
} from '@/utils/elementFieldRules';

/** Subtipo activo que usa un conjunto de campos. */
export interface FieldSubTypeUsage {
  id: number;
  name: string;
  code: string;
  typeId: number;
  typeName?: string;
}

/** Una clave quitada que todavía usa alguna plantilla. */
export interface FieldWarning {
  key: string;
  templates: string[];
  message: string;
}

/** Un conjunto de campos, tal como lo edita el admin. */
export interface FieldSetDetail {
  id: number;
  name: string;
  fields: ElementFieldDefinition[];
  subTypes: FieldSubTypeUsage[];
  warnings: FieldWarning[];
}

export interface SaveFieldSetDto {
  name?: string;
  fields?: ElementFieldDefinition[];
}

/** Cuerpo de un 400 de `/field`: los problemas con la ruta de cada atributo. */
export interface FieldProblemsResponse {
  message: string;
  problems?: FieldProblem[];
}
