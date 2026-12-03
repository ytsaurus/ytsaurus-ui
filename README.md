## YTsaurus platform UI

The repository contains code related to UI for [YTsaurus platform](https://ytsaurus.tech).

### Description

- [packages/ui](https://github.com/ytsaurus/ytsaurus-ui/tree/main/packages/ui) - UI code for YTsaurus platform [CHANGELOG](https://github.com/ytsaurus/ytsaurus-ui/tree/main/packages/ui/CHANGELOG.md)
- [packages/ui-helm-chart](https://github.com/ytsaurus/ytsaurus-ui/tree/main/packages/ui-helm-chart) - helm chart to start YT UI in k8s cluster [CHANGELOG](https://github.com/ytsaurus/ytsaurus-ui/tree/main/packages/ui-helm-chart/CHANGELOG.md)
- [packages/interface-helpers](https://github.com/ytsaurus/ytsaurus-ui/tree/main/packages/interface-helpers) - library contains some helpers for UI [CHANGELOG](https://github.com/ytsaurus/ytsaurus-ui/tree/main/packages/interface-helpers/CHANGELOG.md)
- [packages/javascript-wrapper](https://github.com/ytsaurus/ytsaurus-ui/tree/main/packages/javascript-wrapper) - API library to communicate with YTsaurus platform backends [CHANGELOG](https://github.com/ytsaurus/ytsaurus-ui/tree/main/packages/javascript-wrapper/CHANGELOG.md)

### How to contribute (some notices)

- we prefer `rebases` instead of `squashes` each commit should represent a small logically finished change of code
- use interactive rebase to add changes to your PRs
- all the commits should have a title that corresponds to [convetional commits](https://www.conventionalcommits.org/en/v1.0.0/)
- to release new version of a changed package your PR should contain at least one `fix`/`feat`/`BREAKING_CHANGES` commit
- CHANGELOG.md files are automatically generated from titles of `fix`/`feat`/`BREAKING_CHANGES` commits, so they should have short clear descriptions

## Local libraries

Run `npm run deps:install` in the repository root for a complete installation.
Each library keeps its own dependencies. Lerna/Nx prepares local library
prerequisites in dependency order, runs each available build, and creates npm
archives. The UI installs these archives using root overrides.

To update local libraries without reinstalling all dependencies, run
`npm run deps:ytsaurus` in the repository root or `packages/ui`. Stop the UI dev
server before updating and restart it afterwards. `npm run build` and the dev
commands use the installed packages; they do not rebuild or repack libraries.

The install updates `package.json` and `package-lock.json` with
`file:overrides/*.tgz` references and package integrity values. These changes
remain available for inspection; archives under `overrides/` are generated and
ignored by version control. Review dependency changes before committing.
A complete installation recreates missing archives before installing the app,
including when its manifest already contains local archive references.

CI runs installation with `CHECK_LOCAL_DEPS=1`. It compares the manifests and
lockfile before and after the local package substitution, allowing only known
local package changes. If a library requires additional third-party dependency
changes, update the baseline dependency tree and lockfile explicitly with npm.
`npm run deps:ytsaurus:check` in `packages/ui` performs the same check during an
incremental update. Statoscope checks the resulting application bundles.

The UI Dockerfile remains in `packages/ui`, with the repository root as its
build context. From `packages/ui`, use the existing `npm run docker:build`
command. The image builds local libraries before the application and prunes
only after the application has been built.
