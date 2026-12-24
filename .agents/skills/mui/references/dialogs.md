# Dialogs and confirmations

Adapted from [UI Patterns: Confirmation dialog](https://envydesign.jp/patterns/en/modal-confirm/) and [Modal](https://envydesign.jp/patterns/en/parts/modal/).

## Which one
A dialog interrupts, so first check whether the page itself, or no extra step, would do.

| Situation | Use |
|---|---|
| Cannot be undone, or has effects the button name does not make clear | `openAlert` |
| Easily reversed (resume, activate, toggle, filter) or routine (save, move) | No dialog: do it, then show the flash toast |
| Create or edit a record; the action needs input, such as a reason | `openModal` with a form, `preventClickAway: true` |
| The action needs only a reason (void, waive) | `openModal` with `resources/js/components/common/reason-form.tsx`; pass `isOptional` when the reason may be empty |
| Read-only details | `openModal`; backdrop and Esc may close it |
| Report the result of an action | Toast, never a dialog |

Do not confirm every action: people learn to click through, and miss the confirmation that matters.

## Which variant
| `variant` | Use for | Examples |
|---|---|---|
| `danger` | Data or work is lost for good | Delete a record, stop a medication, cancel a request |
| `warning` | Reversible or limited, but affects care or another person | Hold a medication, deactivate a user, record a missed dose |
| `info` | Nothing is lost, but it starts something significant | Admit a patient |
| `primary` | Use the theme’s primary color for a non-destructive confirmation | Start a new visit |

## Wording
- **`message`**: a question with the verb and the record: `Delete ${unit.name}?`. Not "Are you sure?", "Delete Unit" or "Delete this unit?" when the record has a name. With no name, use its number, or `Delete this appointment?` plus a details table.
- **`description`**: what happens, what or who it affects, and whether it can be undone. Say "This action cannot be undone." only when that is true.
- **`confirmLabel`**: always set it, as verb + noun: `Delete unit`. Never "OK", "Yes" or "Confirm".
- **`cancelLabel`**: the default "Cancel" is fine, except when the action itself cancels something. Then name the safe choice: `Keep appointment` / `Cancel appointment`.
- Color only supports the words; the text must be clear without it.

```tsx
openAlert({
  message: `Delete ${unit.name}?`,
  description: 'This action cannot be undone.',
  variant: 'danger',
  confirmLabel: 'Delete unit',
  onConfirm: () => router.delete(route('settings.units.destroy', unit.id)),
});
```

## Details table
Pass `details` when the title alone cannot tell similar records apart: appointments, lab requests, dispensing records, attachments. Skip it when the name is enough, such as a unit or route.

- Give 2 to 4 rows that identify the record, most telling first: patient, date, number. Not every field.
- `label` values must be unique; `value` is display text, so format dates and use an em dash for missing values.
- Keep consequences in `description`; do not repeat the title or description in the table.

```tsx
openAlert({
  message: 'Delete this appointment?',
  description: 'This action cannot be undone.',
  details: [
    { label: 'Patient', value: patientName },
    { label: 'Date', value: appointmentDate },
  ],
  variant: 'danger',
  confirmLabel: 'Delete appointment',
  onConfirm: deleteAppointment,
});
```

## `DialogActions`
Keep MUI's default layout: buttons in a row on the right, with the default padding and gap. Most dialogs need no props: `<DialogActions>`.

- Do not set `disableSpacing`, `gap`, `px`/`py`, `flexDirection` or button heights in one dialog. If the spacing must change, change it for every dialog in `resources/js/theme.ts`.
- The only `sx` in the confirmation dialog is the divider: `borderTop: 1, borderColor: 'divider'`. A form with `DialogContent dividers` already has that line, so do not add it again.
- Order: the safe button first (`outlined`), the main action last (`contained`).
- Cancel (or `Close`) is `variant="outlined" color="secondary"` in every dialog, not `inherit`.
- Form buttons: Cancel has `type="button"`; the main action has `type="submit"` and `disabled={isProcessing}`.
- Read-only: show one button, `Close`, and leave out the main action.

```tsx
<DialogActions>
  <Button
    type="button"
    onClick={() => closeModal()}
    variant="outlined"
    color="secondary"
  >
    Cancel
  </Button>
  <Button
    type="submit"
    disabled={isProcessing}
    variant="contained"
    startIcon={<Save sx={{ fontSize: 16 }} />}
  >
    {unit ? 'Save' : 'Create'}
  </Button>
</DialogActions>
```

## Already handled by `openAlert`
Do not rebuild these in a page: focus starts on the safe button, a backdrop click does not close it, Esc closes without confirming, and the title, description and details are linked for screen readers.

A confirmation is only UX: the server still authorizes and validates the action.
