import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

/** Shows Laravel validation errors on their fields and focuses the first one. */
export function applyServerErrors<T extends FieldValues>(
  errors: Record<string, string>,
  setError: UseFormSetError<T>,
): void {
  Object.entries(errors).forEach(([field, message], index) => {
    setError(
      field as Path<T>,
      { type: 'server', message },
      { shouldFocus: index === 0 },
    );
  });
}
