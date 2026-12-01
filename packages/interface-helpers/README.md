# interface-helpers

JavaScript helpers for YTsaurus platform UI

## Development

Sources live in `src`. JavaScript and TypeScript modules can coexist during the
incremental migration; existing JavaScript is not type-checked. New TypeScript
modules use strict checking and include generated declarations in the package.

```sh
npm run build
npm run lint
npm test -- --runInBand
npm pack
```

The build runs `tsc` for ESM (`build/esm`) and CommonJS (`build/cjs`), then prepares
`lib` from the CommonJS output. Existing `@ytsaurus/interface-helpers/lib/...` imports keep working.
Both `build` and `lib` are generated directories. The package includes the CommonJS
output and translation dictionaries; source files, tests and build configuration
are excluded. Declarations inferred from legacy JavaScript are not published.

ESM compilation preserves `import`/`export` in migrated modules. Legacy CommonJS
sources keep their `require`/`module.exports` syntax even in `build/esm`. Public ESM
entry points are introduced alongside module migrations; only `lib` is published
at this stage.

Jest runs existing `.spec.js` tests unchanged and supports `.spec.ts` through
`ts-jest`, including TypeScript diagnostics. Migrate tests alongside their module;
there are no TypeScript tests yet.

`npm pack` and publishing build the package first. To validate an unpublished
change in a consumer, install the resulting `.tgz` there and run its usual checks.
Keep temporary dependency paths and lockfile changes out of commits. Automated
delivery of these artifacts to Docker and CI is a separate workflow.

## Install

`npm install --save @ytsaurus/interface-helpers`

## Example

The package root exports `hammer`, `ypath`, and `setLang`:

```js
const {hammer, setLang} = require('@ytsaurus/interface-helpers');

hammer.format.Bytes(123456789); // '117.74 MiB'

setLang('ru');
hammer.format.BytesPerSecond(2048); // '2.00 КиБ/с'
```

Existing imports from `@ytsaurus/interface-helpers/lib/...` remain supported.

## Localization

Formatters use English by default and support Russian. Set the language when
initializing the application and whenever its language changes:

```js
const {setLang} = require('@ytsaurus/interface-helpers/lib/i18n');
const {format} = require('@ytsaurus/interface-helpers/lib/hammer');

setLang('ru');
format.NumberPerSecond(1250, {measure: 'строк'}); // '1 250 строк/с'
format.NumberPerSecond(12.5, {measure: 'Мбит', digits: 1}); // '12.5 Мбит/с'
format.BytesPerSecond(2048); // '2.00 КиБ/с'

setLang('en');
format.NumberPerSecond(1250, {measure: 'rows'}); // '1 250 rows/s'
```

`measure` is a display label supplied by the caller. Translate it in the
application, for example `{measure: i18n('rows')}`. `NumberPerSecond` localizes
the per-second suffix without translating the label or converting the value.
The value must already be expressed in the supplied unit.

The language also controls the labels in `Bytes`, `TimeDuration`, `vCores`, and
`RowsPerSecond`. Numeric formatting, scale selection, and handling of missing
values remain unchanged.

`setLang` is synchronous and only switches the library's translations. The
application configures date localization separately through the shared
`@gravity-ui/date-utils` dependency: await `settings.loadLocale(lang)`, then call
`settings.setLocale(lang)`.
