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

Run these commands from the repository root:

| Command                 | Purpose                                                                                              |
| ----------------------- | ---------------------------------------------------------------------------------------------------- |
| `npm run deps:install`  | Install dependencies and prepare local libraries.                                                    |
| `npm run deps:ytsaurus` | Update local libraries used by the UI.                                                               |
| `npm run deps:ci`       | Perform a clean installation and check for unexpected changes to third-party dependencies, as in CI. |

After changing a library, stop the UI dev server, run `npm run deps:ytsaurus`,
and restart the server. Do this before a production build as well.

For independent library development, use the commands in that library's README.

To build the Docker image, run `npm run docker:build` from `packages/ui`.
The Docker build includes local libraries automatically.
