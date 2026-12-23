import type {
  Control,
  FieldValues,
  Path,
  RegisterOptions,
} from 'react-hook-form';

export type FieldProps<T extends FieldValues = FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  rules?: Omit<
    RegisterOptions<T, Path<T>>,
    'valueAsDate' | 'setValueAs' | 'disabled'
  >;
};
