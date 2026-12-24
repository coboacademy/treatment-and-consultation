---
name: code-style
description: Coding style for PHP and TypeScript/React - blank lines around control flow, formatting, naming, types, props and hooks. Use before writing, editing or reviewing any PHP, TS or TSX code.
---
# Code style

Existing formatter and lint config win (Pint, Prettier, ESLint, TypeScript). Never reformat unrelated code. Format frontend code with `npm run lint:fix`, not by hand; it covers all of `resources/js`, so keep files you did not edit out of the change.

**Reference for React code:** `resources/js/pages/patients/index.tsx`. New code should look like it was written by the same person.

## Blank lines around control flow (PHP and TS)
One blank line above and one below every `if`, `switch`, `match`, `for`, `foreach`, `while`, `do`, `try` block.

Apply the same spacing to every function and method: keep exactly one blank line before its declaration and one blank line after its closing brace. This includes named functions, class methods, and function expressions assigned to variables or passed as callbacks. Do not add blank lines immediately inside the function's opening or closing braces. At the start or end of a file, omit the blank line where no surrounding code exists.

```php
public function sync(Patient $patient): void
{
    $patient->refresh();

    if ($patient->isArchived()) {
        return;
    }

    foreach ($patient->visits as $visit) {
        $visit->touch();
    }

    $patient->markSynced();
}
```
- None right after an opening `{` or right before a closing `}`.
- None inside a chain: `} else {`, `} catch {`, `} finally {`.
- One blank line between methods and logical sections; never two. No trailing spaces; one final newline.

## Layout
- PHP: PSR-12, 4 spaces. TS: formatter config, else 2 spaces. Lines under 100-120 characters.
- Always use braces, even for one line. Break long chains one call per line.

## Naming
| Thing | Style | Example |
|---|---|---|
| Model / table | singular Pascal / plural snake | `ProjectTask` / `project_tasks` |
| DB columns, props from Laravel | snake_case, not remapped | `created_at` |
| Controller, policy | singular | `ProjectController` |
| Form Request | verb + model | `StoreProjectRequest` |
| Route URI / name | plural kebab / dotted | `project-tasks.store` |
| Permission | snake_case `{action}_{resource}` | `view_patient` |
| Component / its file | PascalCase / kebab-case | `PatientForm` in `create-or-edit.tsx` |
| Hook, helper, variable | camelCase | `useDebouncedSearch` in `use-debounced-search.ts`, `formatDob` |
| Props type | `Props`, one per file | `type Props = { patient?: IPatient }` |
| Model / form data interface | `I` prefix, in `interfaces/` | `IPatient`, `IPatientFormData` |
| True constant | UPPER_SNAKE_CASE | `MAX_ROWS` |
| Boolean | is/has/can | `isActive`, `canEdit` |
| Handler / callback prop | `handleX` / `onX` | `handleDelete`, `onPatientSaved` |
| Function that opens a modal | `openX` | `openPatientForm` |
| Pure helper | verb + noun | `getKhmerName`, `formatDob` |

All frontend files and folders are kebab-case. Avoid abbreviations.

## PHP
- Type parameters, properties and returns. Constructor injection; no manual construction of services.
- Early returns over nesting. `===` / `!==`. Small, focused methods. No magic values: use enums or constants.
- One class per file; import classes. PHPDoc only for what types cannot say (generics, array shapes).

## TypeScript / React
- `type Props` for component props, `interface` for models and form data. No `React.FC`.
- In JSX, write static string props with double quotes and no expression braces (for example, `<Head title="Patient List" />`, not `<Head title={'Patient List'} />`). Render static text directly (for example, `<Typography>Patient List</Typography>`, not `<Typography>{'Patient List'}</Typography>`). Use braces only when a prop or child needs a JavaScript expression.
- `import type` for types. No `any`: use `unknown` and narrow.
- `const` by default, never `var`. `===`. Early returns. Use `?.` and `??`, but do not hide real errors.
- `async`/`await` with error handling. No `console.log`.
- One main component per file; small private helpers may stay with it.
- State stays local. Compute derived values during render, do not store them.
- `useEffect` only for external sync (subscriptions, timers, DOM), with correct dependencies and cleanup.
- No `useMemo`/`useCallback` by default; only for a measured problem or required stability.
- Import MUI icons using their exported names directly; avoid aliases. For example, use `Edit` instead of `Edit as Pencil`, and update JSX usages to `<Edit />`.
- List keys are stable ids, not the index. Functional updates when state depends on its previous value.
- Composition over many boolean props. No wrapper such as `CustomButton` without a real need.

## File order (TSX)
One blank line between groups:
1. Imports: packages first, then `@/...`, then relative. No duplicate imports from one package.
2. `type Props`.
3. Constants and pure helpers. Anything that needs no props, state or hooks lives here, outside the component.
4. Component as an arrow function: hooks, derived values, handlers, `columns` or other config, then `return`.
5. `export default`.

Keep exactly one blank line above and one below every component export, both `export default PatientForm;` and inline `export const PatientForm = ...`. When the export is the last line of the file, end with the final newline only, because Prettier removes a trailing blank line.

```tsx
const PatientForm = ({ patient }: Props) => {
  return <Input control={control} name="name" />;
};

export default PatientForm;
```

## Keep it clean
- Same expression twice? Name it once: `const indexUrl = route('patients.index')`, `getKhmerName(patient)`.
- Create and edit share one function or component with an optional model argument, not two near-copies.
- Name a condition used more than once or hard to read: `const isMale = row.gender === 'male'`.
- Destructure what you use: `({ row }) => ...`, not `params.row as IPatient`. Type the generic (`GridColDef<IPatient>[]`) instead of casting.
- Reuse `hooks/`, `utils/` and `components/` before writing a helper. Move a helper there only when a second file needs it.
- Handler with one call: inline arrow. More than one step: a named handler above `return`.

## No comments
Comments are banned in all code: PHP, TS, TSX, CSS and Blade. No `//`, `/* */`, `{/* */}`, `<!-- -->` or `#` notes, and no section labels such as `{/* Action Buttons */}`.
- Use clear names, or extract a named function or component. Explain reasons in your reply or the commit body; protect a non-obvious rule with a test.
- Only exceptions, because tools read them: PHPDoc types (generics, array shapes) with no prose, and directives such as `@ts-expect-error` or `eslint-disable-next-line`.
- Delete the descriptions that `php artisan make:*` generates.
- Enforced by the `local/no-comments` ESLint rule and `tests/Unit/NoCommentsTest.php`. Never disable them. Framework files in `config/` and migrations up to 2026-12-23 are exempt; do not edit those only to remove comments.
- Remove dead code and unused imports.
