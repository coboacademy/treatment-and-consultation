import {
  get,
  type FieldValues,
  type Path,
  type UseFormSetError,
} from 'react-hook-form';

const isFieldValue = (value: unknown) =>
  value === null ||
  Array.isArray(value) ||
  !['undefined', 'object'].includes(typeof value);

export const setServerErrors = <T extends FieldValues>(
  errors: Record<string, string>,
  data: T,
  setError: UseFormSetError<T>,
) => {
  const hiddenMessages: string[] = [];

  Object.entries(errors).forEach(([field, message]) => {
    if (!isFieldValue(get(data, field))) {
      hiddenMessages.push(message);

      return;
    }

    setError(field as Path<T>, { type: 'server', message });
  });

  if (hiddenMessages.length > 0) {
    setError('root', { type: 'server', message: hiddenMessages.join(' ') });
  }
};
