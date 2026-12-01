# interface-helpers

Formatting, value inspection, and YPath helpers for YTsaurus platform UI.

## Install

```sh
npm install --save @ytsaurus/interface-helpers
```

## Usage

The package root exports `hammer`, `ypath`, and `setLang`:

```js
const {hammer, ypath} = require('@ytsaurus/interface-helpers');

hammer.format.Bytes(123456789); // '117.74 MiB'
ypath.getValue({price: {$value: 42}}, '/price'); // 42
```

`hammer` groups formatters (`format`), value inspection helpers (`type`), and
utility functions (`utils`). `ypath` provides helpers for reading YSON values
and attributes and parsing YPath expressions.

## Localization

Formatters use English by default and support Russian. Set the language when
initializing the application and whenever its language changes:

```js
const {hammer, setLang} = require('@ytsaurus/interface-helpers');
const {format} = hammer;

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
`RowsPerSecond`. Language selection does not affect numeric formatting, scale
selection, or handling of missing values.

`setLang` is synchronous and only switches the library's translations. The
application configures date localization separately through the shared
`@gravity-ui/date-utils` dependency: await `settings.loadLocale(lang)`, then call
`settings.setLocale(lang)`.

## Development

Sources live in `src`. The build accepts JavaScript and TypeScript. TypeScript
uses strict checking; JavaScript type checking is disabled.

```sh
npm run build
npm run lint
npm test -- --runInBand
npm pack
```

`npm run build` compiles sources with `tsc` into `build/esm` and `build/cjs`.
Both directories are included in the npm package with translation dictionaries
and source maps. The package uses `build/cjs/index.js` as its CommonJS entry
point and `build/esm/index.js` as its bundler entry point. Type declarations are
not emitted.

The ESM target preserves `import`/`export` syntax. CommonJS source files retain
`require`/`module.exports` in both build targets.

Jest runs `src/**/*.spec.js` and `src/**/*.spec.ts`. TypeScript tests use
`ts-jest` with type diagnostics enabled.

`npm pack` and `npm publish` run the build automatically. To check the package in
a consuming application, install the `.tgz` produced by `npm pack` and run the
application's checks.
