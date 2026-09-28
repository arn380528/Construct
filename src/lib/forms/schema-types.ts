export type FieldType =
  | 'number' | 'text' | 'textarea' | 'select' | 'radio' | 'multiselect' | 'boolean';

export interface FieldOption { value: string; label: string }

export interface ShowIf {
  key: string;                       // another field's key
  equals?: string | number | boolean;
  in?: Array<string | number | boolean>;
}

export interface FormField {
  key: string;                       // snake_case, unit suffix where relevant. NEVER rename after release
  label: string;
  type: FieldType;
  required?: boolean;
  unit?: string;                     // display unit, e.g. "sq ft", "m", "mm"
  min?: number;
  max?: number;
  placeholder?: string;
  help?: string;
  options?: FieldOption[];           // for select | radio | multiselect
  showIf?: ShowIf;
}

export interface FormSchema { version: number; fields: FormField[] }
