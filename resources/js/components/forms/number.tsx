import type { ComponentProps } from 'react';
import type { FieldValues } from 'react-hook-form';
import Input from './input';

type Props<T extends FieldValues = FieldValues> = Omit<
  ComponentProps<typeof Input<T>>,
  'type' | 'multiline' | 'select'
>;

const NumberInput = <T extends FieldValues = FieldValues>(props: Props<T>) => (
  <Input {...props} type="number" />
);

export default NumberInput;
