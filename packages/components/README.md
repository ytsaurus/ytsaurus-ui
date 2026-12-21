# @ytsaurus/components

A library of **core React components** for building UIs around YTsaurus.

---

## Installation

Install the package together with its **peer dependencies**:

```bash
npm install @ytsaurus/components
```

Required versions: `react` / `react-dom` ≥ 16.8, `@gravity-ui/uikit` ≥ 7, `@gravity-ui/icons` ≥ 2, `@gravity-ui/table` ≥ 1, `@gravity-ui/date-utils` ≥ 2 (see `package.json`).

Your app must load base UIKit styles. Theming is up to the host application:

```ts
import '@gravity-ui/uikit/styles/styles.css';
```

---

## Entry points

| Import                             | Purpose                                                                                                                                                     |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`@ytsaurus/components`**         | Components (`ColumnCell`, `MetaTable`, …), types, hooks (`useNavigationTableData`), **HTTP helpers** for navigation (see below).                            |
| **`@ytsaurus/components/modules`** | **`NavigationTable`** shell plus **`NavigationSchemaTab`**, **`NavigationPreviewTab`**, **`NavigationMetaTab`** (and types such as `NavigationTableProps`). |

The root entry re-exports **`src/api`**: a single place for loading table data and the YT API wrapper.

---

## API for tables and the cluster

In the package sources everything is wired from **`src/api/index.ts`**:

- **`loadTableAttributesByPath`** — given a table path, loads attributes and rows; returns the payload used by the tabs (schema, preview, meta).
- **`loadFolderByPath`**, **`loadNodeByPath`** — load navigation nodes by path.
- **`ytApiV3`** — low-level YT v3 client (from `@ytsaurus/javascript-wrapper`).

After installation import from the package root:

```ts
import {
  loadTableAttributesByPath,
  loadFolderByPath,
  loadNodeByPath,
  ytApiV3,
} from '@ytsaurus/components';
```

For **`YTApiSetup`** and full function signatures see the published types (`build/esm` after `npm run build`) or **`src/api/navigation/*.ts`**.

---

### Selecting columns

Pass `columns: string[]` in the options of `loadTableAttributesByPath` or the config of `loadNodeByPath` to load specific columns. Key columns from the schema are included automatically and duplicate names are removed. Omit `columns` or pass `[]` to keep the default preview behavior controlled by `defaultTableColumnLimit`. An explicit selection takes precedence over that limit in the `web_json` output format.

The result retains the full schema and the existing column list; the selection controls which column values are returned in rows. Both static and dynamic table loaders return `incompleteColumns: boolean`. This reflects the response's `incomplete_columns` flag: some columns were excluded by the output format, whether due to the default limit or an explicit selection. It does not by itself mean that the limit was exceeded or identify which columns were excluded. Consumers can use this flag to display their own indication.

## `NavigationTable` module

Implementation: **`src/modules/NavigationTable`**. From npm:

```ts
import {NavigationTable} from '@ytsaurus/components/modules';
```

The component is **presentational**: you pass loaded data (`table`), optional schema filter (`filter`), callbacks, and YSON settings for preview. When `table` is null, `emptyMessage` is shown.

Tabs can also be used on their own: import **`NavigationSchemaTab`**, **`NavigationPreviewTab`**, or **`NavigationMetaTab`** from the same entry point.

### Minimal example

Below, data is loaded with **`loadTableAttributesByPath`** and rendered with **`NavigationTable`**. Replace `setup` and `options` with your cluster proxy, limits, user, etc.; this is only a structural sketch.

```tsx
import {useCallback, useEffect, useState} from 'react';
import {ThemeProvider} from '@gravity-ui/uikit';
import '@gravity-ui/uikit/styles/styles.css';

import {loadTableAttributesByPath} from '@ytsaurus/components';
import {NavigationTable} from '@ytsaurus/components/modules';

type LoadedNavigationTable = Awaited<ReturnType<typeof loadTableAttributesByPath>>;

const TABLE_PATH = '//home/my_cluster/my_table';

export function TableExplorer() {
  const [table, setTable] = useState<LoadedNavigationTable | null>(null);
  const [schemaFilter, setSchemaFilter] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await loadTableAttributesByPath(
        TABLE_PATH,
        {
          proxy: 'https://your-yt-proxy.example/', // see YTApiSetup
          // requestHeaders, JSONSerializer, … as needed
        },
        {
          clusterId: 'my_cluster',
          login: 'robot-user',
          limit: 100,
          columns: ['zeliboba_relevance'], // Key columns are included automatically.
          cellSize: 256,
          useYqlTypes: true,
          showDecoded: false,
          // docsUrls, navigationTableConfig — see option types
        },
      );
      setTable(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <ThemeProvider theme="light">
      {error && <p>{error}</p>}
      <NavigationTable
        table={table}
        filter={schemaFilter}
        onFilterChange={setSchemaFilter}
        emptyMessage="Pick a table or load data"
      />
    </ThemeProvider>
  );
}
```

A fuller integration (Redux, `navigationTableConfig`, doc links) lives in **`packages/ui`** (e.g. query-tracker actions and meta config for `MetaTable`).

### Extra schema columns

Pass **`additionalSchemaColumns`** to append custom columns after the default **Name** / **Type** columns of the schema tab. Each item is an **`ExternalSchemaColumn`** (a `@gravity-ui/react-data-table` column over `NavigationTableSchema`):

```tsx
import {NavigationTable, type ExternalSchemaColumn} from '@ytsaurus/components/modules';

const additionalSchemaColumns: ExternalSchemaColumn[] = [
  {
    name: 'description',
    header: 'Description',
    sortable: false,
    render: ({row}) => row.name, // `row` is a NavigationTableSchema entry
  },
];

<NavigationTable table={table} additionalSchemaColumns={additionalSchemaColumns} />;
```

A real example — external schema description columns (title/description with a source link) — lives in **`packages/ui`** (`useExternalSchemaColumns`).

### Previewing truncated cells

Values larger than the read limits (`field_weight_limit` / `string_weight_limit` of the request output format) arrive marked as incomplete, and the preview tab renders them as truncated. Pass **`onShowPreview`** to let the user load such a value in full: the cell then shows a preview button, awaits the handler, and it is up to you to put the loaded value back into `table`.

```tsx
<NavigationTable
  table={table}
  onShowPreview={async (columnName, rowIndex, tag) => {
    const value = await loadFullCellValue({path, columnName, rowIndex, tag});
    setTable((prev) => injectCellValue(prev, columnName, rowIndex, value));
  }}
/>
```

`tag` is the YQL type tag of the value, when there is one; use it to decide whether the value can be shown inline or needs a dedicated viewer. Without `onShowPreview` no preview button is rendered.

---

## `useNavigationTableData` hook

If you prefer to own loading by path, use **`useNavigationTableData`** from **`@ytsaurus/components`** with a **`NavigationTableDataAdapter`** and still render **`NavigationTable`** from **`@ytsaurus/components/modules`**. See **`src/hooks/useNavigationTableData.ts`**.

---

## Building the package

From **`packages/components`**:

```bash
npm run build
```

Output: **`build/esm/`** (`main` / `exports` / `types` in `package.json`).

---

## Storybook

Locally: **`npm run storybook`** (port **6006**). If **`npm run build:storybook`** created **`storybook-static`**, Vite dev may reload excessively — that directory is ignored in **`.storybook/main.ts`**; if anything glitches, remove **`node_modules/.cache/storybook`**.

---

## `theme-default.scss`

**`theme-default/theme-default.scss`** at the package root is used by **Storybook** and **Playwright** in this repo only and is **not** part of the published npm bundle (`files` in `package.json`). Configure Gravity UI theming in your own app.

## Local dependencies

Local YTsaurus libraries are linked through relative `file:` dependencies.
Keep their sibling directories when checking out or mounting `components`.
Run `npm run deps:install` in this directory to install its own dependencies.

`npm run storybook` reads component sources and updates the preview when they
change. It does not need `npm pack` or a pre-existing `build` directory. The
current helper and JavaScript wrapper packages expose their `lib` files directly.
Use `npm run build` to generate the library output consumed by applications.
To update an application, stop its dev server, run its `deps:ytsaurus` command,
and restart it.

TypeScript and Storybook preserve dependency symlink paths so local packages
resolve correctly. Component visual tests use the existing CommonJS plugin;
their Docker wrapper mounts the sibling package directories as well.
