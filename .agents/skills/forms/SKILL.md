---
name: forms
description: Build forms with React Hook Form and MUI in this Inertia app - shared field components, default values, validation rules, server errors, submit state. Use when creating or editing any form, form dialog, login page or input component.
---
# Forms: React Hook Form + MUI

**References:**
- `resources/js/pages/categories/partials/create-or-edit.tsx`: a complete small form. Copy it for a new form; its submit code is the standard for every form.
- `resources/js/pages/patients/partials/create-or-edit.tsx`: layout, sections and dependent fields for a larger form.

## Choose
| Form | Use |
|---|---|
| User enters or edits data (default, login included) | React Hook Form + shared fields |
| No validated fields: search box, single button | `SearchBar`, or Inertia `<Form>` |
| Existing form using another approach | Keep it |

Do not add wrapper packages such as `react-hook-form-mui`.

## Shared fields
Use `resources/js/components/forms/`: `input`, `number`, `select`, `textarea`, `date`, `date-time`, `checkbox`, `checkbox-group`, `autocomplete`, `multi-autocomplete`, `server-autocomplete`. Do not repeat `useController` + `TextField` in pages.

## Take from the patient form
- Fixed options as a module constant: `BLOOD_GROUPS`.
- `getDefault<Model>Values(model?)` above the component, returning the full `I<Model>FormData` for both create and edit.
- An optional model prop decides create or edit.
- `DialogContent dividers` with `Typography variant="h6"` section titles and `Grid container spacing={3}`, then `DialogActions` with Cancel (`outlined`, `secondary`) and Save/Create (`contained`, `Save` icon).
- A parent field that changes clears its dependent fields in `onChange`, and dependents are `disabled` until the parent has a value.

## Do not copy from the patient form
These are older parts of that file. Do not change them unless the task is about that form.

| In the patient form | In new code |
|---|---|
| Hardcoded `/patients/${id}` | `route('patients.update', patient.id)` |
| The same options object written for `put` and `post` | one shared `visitOptions` |
| Save button with `onClick`, no form element | `<Box component="form">` and `type="submit"`, so Enter works |
| Server errors ignored | `onError` with `setError`, for create and edit |
| `watch()` | `useWatch` |
| Four near-identical fetch effects | one small hook that takes the URL |

## Submit
From `CategoryForm`; the surrounding component, imports and markup are in that file.
```tsx
const onSubmit = handleSubmit((data) => {
  const visitOptions = {
    onStart: () => setIsProcessing(true),
    onSuccess: () => closeModal(),
    onError: (errors: Record<string, string>) => {
      Object.entries(errors).forEach(([field, message]) => {
        setError(field as Path<ICategoryFormData>, { type: 'server', message });
      });
    },
    onFinish: () => setIsProcessing(false),
  };

  if (category) {
    router.put(
      route('settings.categories.update', category.id),
      { ...data },
      visitOptions,
    );

    return;
  }

  router.post(route('settings.categories.store'), { ...data }, visitOptions);
});
```

## Rules
- Every field has a default value: `''`, `false`, `null` or `[]`, never `undefined`.
- `rules.required` validates and draws the asterisk. Client rules cover required and format only; Laravel validates everything again.
- Use `isProcessing`, not RHF `isSubmitting`: Inertia visits do not return a promise, so it ends too early.
- Keep input after a failed submit. Reset only on success or user action.
- A server error for something that is not a visible field needs its own `Alert` or toast; `setError` alone would hide it.
- React to another field with `useWatch` or the field's `onChange`, not an effect.
- Password show/hide button: `aria-label` says what a click does ("Show password" while hidden), and it stays reachable with Tab.

## Field component standard
Every field in `resources/js/components/forms/`:
- Uses `useController`, not the `<Controller>` render prop.
- Is generic over `FieldValues` (`<T extends FieldValues = FieldValues>`) so `control: Control<T>` and `name: Path<T>` stay type-safe; the shared prop shape is `FieldProps<T>` from `@/types/form`.
- Accepts `control`, `name`, `rules` and `label`; omits `className` from extended HTML attributes because it is managed internally.
- Shows `*` on the label when `rules.required` is truthy, sets MUI `error` for invalid fields, shows `fieldState.error?.message` as helper text and uses the theme's focus styles.

## Adding a field type
Only when no shared field fits. Connect the MUI component; do not rebuild it.
1. If it is a kind of text field, wrap `input.tsx` like `number.tsx`, `textarea.tsx` and `select.tsx` do. Otherwise use `useController({ name, control, rules })` with `FieldProps<T>`.
2. Put `field.ref` on the real input, never the root, so RHF can focus and scroll to it on error: `inputRef` for `TextField`, `Select` and pickers, `slotProps.input.ref` for `Checkbox`.
3. Connect `field.onBlur`. Pass other MUI props through, and call the caller's `onChange`/`onBlur` after RHF's.
4. No colors, sizes or business rules inside the field.
