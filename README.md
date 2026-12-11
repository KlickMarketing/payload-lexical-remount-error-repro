# Repro: Lexical rich text field clears its server validation error when it mounts again

A `richText` (Lexical) field that the server refused loses its error as soon as the field unmounts and mounts again, for example after switching to another tab of a `tabs` field and back.
Nothing was edited, and the server would refuse the same value again.
A `text` field next to it keeps its error.

`payload`, `@payloadcms/ui`, `@payloadcms/richtext-lexical`, `@payloadcms/next`, `@payloadcms/db-sqlite` `3.96.0`, `next` `16.4.6`, `react` `19.2.9`.

## Run

```sh
pnpm i
pnpm exec playwright install chromium
pnpm repro
```

No `.env` is needed: the config falls back to `file:./repro.db` and a fixed development secret.
`pnpm repro` starts `next dev` on port 3000, seeds the template's test user and runs `tests/e2e/lexical-remount.e2e.spec.ts`.
On 3.96.0 the test fails at its last assertion: Title still has the error, Body does not.

```text
Locator: locator('.field-type.rich-text-lexical')
Expected pattern: /(^|\s)error(\s|$)/
Received string:  "field-type rich-text-lexical rich-text-lexical--show-gutter"
```

## Setup

`src/collections/Posts.ts`:

```ts
export const Posts: CollectionConfig = {
  slug: 'posts',
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            { name: 'title', type: 'text', required: true },
            { name: 'body', type: 'richText', required: true },
          ],
        },
        { label: 'Other', fields: [{ name: 'note', type: 'text' }] },
      ],
    },
  ],
}
```

## Steps by hand

1. `pnpm dev`, open `http://localhost:3000/admin` and create the first user.
2. Posts → Create New. Leave Title and Body empty and click Save. The server answers 400 and both fields show "This field is required."
3. Click the "Other" tab, then the "Content" tab.

Seen: Title still shows its error. Body shows none (`valid: true`, no `errorMessage` in the form state).

Expected: Body keeps its error until its value changes or a later save or form-state check clears it, as Title does.

## Where the fix goes

`packages/richtext-lexical/src/field/Field.tsx`. The client field never receives a `validate` function, and the Lexical field's validator answers `true` in that case:

```ts
const memoizedValidate = useCallback<Validate>(
  (value, validationOptions) => {
    if (typeof validate === 'function') {
      return validate(value, { ...validationOptions, required })
    }
    return true
  },
  [validate, required],
)
```

On mount, `useField` (`packages/ui/src/forms/useField/index.tsx`) reads `valid: false` from the form state, runs that validator in its throttled effect, gets `true`, and dispatches `UPDATE` with `valid: true, errorMessage: undefined`.
The `text` field's validator returns nothing when there is no `validate` function (`packages/ui/src/fields/Text/index.tsx`), which `useField` treats as "no verdict", so the stored error stays.

Returning nothing from the Lexical field's `memoizedValidate` in that case, as the other fields do, makes `pnpm repro` pass (checked by editing the built client chunk in `node_modules`):

```diff
       if (typeof validate === 'function') {
         return validate(value, { ...validationOptions, required })
       }
-      return true
     },
```

The rest of this repo is the unchanged `create-payload-app@3.96.0 -t blank` template (SQLite).
