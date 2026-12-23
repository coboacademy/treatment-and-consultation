---
name: forms
description: Build forms with React Hook Form and MUI in this Inertia app - shared field components, default values, validation rules, server errors, submit state. Use when creating or editing any form, form dialog, login page or input component.
---
# Forms: React Hook Form + MUI

**Reference:** `resources/js/pages/patients/partials/create-or-edit.tsx`. Follow its layout, sections and naming; use the skeleton below for submitting.

## Choose
| Form | Use |
|---|---|
| User enters or edits data (default, login included) | React Hook Form + shared fields |
| No validated fields: search box, single button | `SearchBar`, or Inertia `<Form>` |
| Existing form using another approach | Keep it |

Do not add wrapper packages such as `react-hook-form-mui`.

## Shared fields
Use `resources/js/components/forms/`: `input`, `number`, `select`, `textarea`, `date`, `date-time`, `checkbox`, `checkbox-group`, `autocomplete`, `multi-autocomplete`, `server-autocomplete`. Never use the `*-deprecated` files. Do not repeat `useController` + `TextField` in pages.

## Take from the patient form
- Fixed options as a module constant: `BLOOD_GROUPS`.
- `getDefault<Model>Values(model?)` above the component, returning the full `I<Model>FormData` for both create and edit.
- An optional model prop decides create or edit.
- `DialogContent dividers` with `Typography variant="h6"` section titles and `Grid container spacing={3}`, then `DialogActions` with Cancel (`outlined`) and Save/Create (`contained`, `Save` icon).
- A parent field that changes clears its dependent fields in `onChange`, and dependents are `disabled` until the parent has a value.

## Do not copy from the patient form
These are older parts of that file. Do not change them unless the task is about that form.

| In the patient form | In new code |
|---|---|
| Hardcoded `/patients/${id}` | `route('patients.update', patient.id)` |
| The same options object written for `put` and `post` | one shared `visitOptions` |
| Save button with `onClick`, no form element | `<Box component="form">` and `type="submit"`, so Enter works |
| Server errors ignored | `onError` with `setError` |
| `watch()` | `useWatch` |
| Four near-identical fetch effects | one small hook that takes the URL |

## Skeleton
```tsx
import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import { Box, Button, DialogActions, DialogContent, Grid } from '@mui/material';
import { useForm, type Path } from 'react-hook-form';

import Input from '@/components/forms/input';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type { ICategory, ICategoryFormData } from '@/interfaces';

type Props = {
  category?: ICategory;
};

const getDefaultCategoryValues = (category?: ICategory): ICategoryFormData => ({
  name: category?.name ?? '',
  description: category?.description ?? '',
});

const CategoryForm = ({ category }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<ICategoryFormData>({
    defaultValues: getDefaultCategoryValues(category),
  });

  const onSubmit = handleSubmit((data) => {
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: closeModal,
      onError: (errors: Record<string, string>) => {
        Object.entries(errors).forEach(([field, message]) => {
          setError(field as Path<ICategoryFormData>, {
            type: 'server',
            message,
          });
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

  return (
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Input
              control={control}
              name="name"
              label="Name"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={12}>
            <Textarea
              control={control}
              name="description"
              label="Description"
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button type="button" onClick={closeModal} variant="outlined">
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isProcessing}
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          {category ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default CategoryForm;
```

## Rules
- Every field has a default value: `''`, `false`, `null` or `[]`, never `undefined`.
- `rules.required` validates and draws the asterisk. Client rules cover required and format only; Laravel validates everything again.
- Use `isProcessing`, not RHF `isSubmitting`: Inertia visits do not return a promise, so it ends too early.
- Keep input after a failed submit. Reset only on success or user action.
- A server error for something that is not a visible field needs its own `Alert` or toast; `setError` alone would hide it.
- React to another field with `useWatch` or the field's `onChange`, not an effect.
- Password show/hide button: `aria-label` says what a click does ("Show password" while hidden), and it stays reachable with Tab.

## Adding a field type
Only when no shared field fits. Connect the MUI component; do not rebuild it.
1. `useController({ name, control, rules })`, generic over `FieldValues` like `input.tsx`.
2. Put `field.ref` on the real input so focus on error works.
3. Pass other MUI props through; show `fieldState.error?.message` as helper text.
4. No colors, sizes or business rules inside the field.
