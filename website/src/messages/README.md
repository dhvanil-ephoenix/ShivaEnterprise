# Website copy

`en.json` and `es.json` are the website's translation dictionaries. Keep the same
keys in both files. UI components read them through `useLanguage()`; shared
non-React code can use `translate()` from `src/lib/i18n.ts`.

Put visible headings, descriptions, buttons, placeholders and accessibility labels
here. Keep product names and specifications in the catalog data, and company
contact details in `src/config/site.config.ts`.

Use named placeholders such as `{count}` and pass their values to
`t('some.key', { count })`. Do not embed JavaScript expressions in message strings.
Avoid `t('some.key') || 'English copy'`: a missing key is already a non-empty
string. Add the translation in both dictionaries instead.

Run `npm test` after changing keys. The translation tests check dictionary parity
and references from the page, component and configuration files.
