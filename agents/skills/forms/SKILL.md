---
name: forms
description: Build forms with React Hook Form and MUI in an Inertia app - shared field components, validation rules, server errors, submit state. Use when creating or editing any form, form dialog, login page or input component.
---
# Forms: React Hook Form + MUI

## Choose
| Form | Use |
|---|---|
| User enters or edits data (default, login included) | React Hook Form + shared fields |
| No validated fields: search box, single button | Inertia `<Form>` |
| Project already uses another form approach | Keep it |

`react-hook-form` not installed? Ask before adding it. Do not add wrapper packages such as `react-hook-form-mui`.

## Shared fields
Reuse the project's own fields first (often `components/form/`). If there are none, copy only what the form needs:

| Template in `assets/` | Copy to | For |
|---|---|---|
| `FormTextField.tsx` | `resources/js/components/form/` | text, email, password, number, multiline |
| `FormSelect.tsx` | same | one choice from `options` (needs `FormTextField`) |
| `FormCheckbox.tsx` | same | boolean |
| `applyServerErrors.ts` | `resources/js/lib/` | Laravel errors to fields |

## Pattern
```tsx
const [isProcessing, setIsProcessing] = useState(false);
const { control, handleSubmit, setError } = useForm<ProjectFormData>({
  defaultValues: { name: project?.name ?? '' },
});

const onSubmit = handleSubmit((data) => {
  router.visit(project ? update(project.id) : store(), {
    data: { ...data },
    preserveScroll: true,
    onStart: () => setIsProcessing(true),
    onSuccess: onClose,
    onError: (errors) => applyServerErrors(errors, setError),
    onFinish: () => setIsProcessing(false),
  });
});
```
```tsx
<Stack component="form" spacing={2} onSubmit={onSubmit} noValidate>
  <FormTextField
    control={control}
    name="name"
    label="Name"
    required
    rules={{ required: 'Name is required.' }}
  />
  <Button type="submit" variant="contained" loading={isProcessing}>Save</Button>
</Stack>
```

## Rules
- Every field has a default value: `''`, `false`, `null` or `[]`, never `undefined`.
- `required` only draws the asterisk; `rules` validates. Client rules cover required and format only. Laravel validates everything again.
- Use `isProcessing`, not RHF `isSubmitting`: Inertia visits do not return a promise, so it ends too early.
- Keep input after a failed submit. Reset only on success or user action.
- To react to another field use `useWatch`, not `watch()` (React Compiler safe) and not an effect.
- Number inputs return strings; validate with `integer` or `numeric` in Laravel.
- Password show/hide button: `aria-label` says what a click does ("Show password" while hidden), and it stays reachable with Tab.

## Adding a field type
Only connect; do not redesign. For date pickers or autocomplete, connect the MUI component, never rebuild it.
1. `useController({ name, control, rules })`.
2. Put `field.ref` on the real input (`inputRef`, or `slotProps.input.ref` for Checkbox and Switch) so focus on error works.
3. Pass other MUI props through; show `fieldState.error.message` as helper text.
4. No colors, sizes or business rules inside the field.
