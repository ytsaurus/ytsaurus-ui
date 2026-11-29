## Configuration

By default the application uses base configuration from `path_to_dist/server/configs/common.js` file. And it might be expanded by additional files throgh special variables:

- `APP_ENV` - if defined then tries to expand base config from `path_to_dist/server/config/{APP_ENV}.js`
- `APP_INSTALLATION` - if defined then tries to expand base config from:
  - `path_to_dist/server/config/{APP_INSTALLATION}/common.js`
  - `path_to_dist/server/config/{APP_INSTALLATION}/{APP_ENV}.js` (if APP_ENV is defined)

There are different options that allow to change behavior of the application.

Example of usage for 'custom' installation:

1. Set environment variable APP_INSTALLATION=cusom
2. Create path_to_dist/server/config/custom/common.js with some redefinitions:

```js
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = {
  someOption1: someValue;
  ...
}
```

### Authentication & Authorization

#### `authCookieDomain`

The `authCookieDomain` option is required for uploading files and tables. Example: `authCookieDomain=".ytsaurus.my.domain"`.
Make sure `ClusterConfig.externalProxy` value is a subdomain for the value.

#### Password

To enable password authentication/authorization you have to set `YTCoreConfig.allowPasswordAuth = true`.

#### OAuth

To use oauth authentication, it is necessary to define configurations `ytOAuthSettings`.

`ytOAuthSettings` - OAuth config

An example of configuration:

```js
ytOAuthSettings: {
    baseURL: 'http://keycloak.some-domain.com',
    authPath: 'realms/test-realm/protocol/openid-connect/auth',
    tokenPath: 'realms/test-realm/protocol/openid-connect/token',
    logoutPath: 'realms/test-realm/protocol/openid-connect/logout',
    clientId: 'test-client',
    clientSecret: process.env.KEYCLOAK_CLIENT_SECRET,
    scope: 'openid profile',
    buttonLabel: 'Login via Keycloak', // OPTIONAL. By default equal `Login via SSO`
}
```

### UISettings

`uiSettings` object from config is passed to user's browser "as is" and might it be accessed as `window.__DATA__.uiSettings`.

#### `uiSettings.schedulingDenyRootAsParent`

The opetion denies to create pool with `<Root>` parent from the UI

#### `uiSettings.reShortNameFromAddress`

The option allows to define regular expression with named groups `shortname` and `suffix` to extract short name from address of node. `suffix`-group is optional, but if it is preset it will be concatenated with shortname.

#### `uiSettings.reShortNameFromTabletNodeAddress`

The option is similar to `reShortNameFromAddress` but it is applied only to bundles/tablets/cells specific parts of UI, the option do not affects `Components/Nodes`.

##### `uiSettings.schedulingMonitoring`

```ts
{
  schedulingMonitoring: {urlTemplate: string; title?: string}
}
```

`schedulingMonitoring.urlTemplate` allows to define parametrized template of url for external monitoring dashbord of a pool.
If defined then `${title} ?? 'Monitoring'` tab will be present as a link generated from the template.
The template supports following parameters: `{ytCluster}`, `{ytPool}`, `{ytPoolTree}`, all the parameters will be replaced with corresponiding values.
Example of usage:

```js
{
  uiSettings: {
    schedulingMonitoring: {
      urlTemplate:
        'https://my.monitoring.service/scheduling?cluster={ytCluster}&pool={ytPool}&tree={ytPoolTree}',
      title: 'My monitoring',
    },
  },
};
```

##### `uiSettings.accountsMonitoring`

```ts
{
  accountsMonitoring: {urlTemplate: string; title?: string}
}
```

`accountsMonitoring.urlTemplate` allows to define parametrized template of url for external monitoring dashbord of an account.
If defined then `${title} ?? 'Monitoring'` tab will be present as a link generated from the template.
The template supports following parameters: `{ytCluster}`, `{ytAccount}`. All the parameters are optional and will be replaced with corresponiding values.
Example of usage:

```js
{
  uiSettings: {
    accountsMonitoring: {
      urlTemplate: 'https://my.monitoring.service/accounts?cluster={ytCluster}&account={ytAccount}',
      title: 'My monitoring',
    },
  },
};
```

##### `uiSettings.bundlesMonitoring`

```ts
{
  bundlesMonitoring: {urlTemplate: string; title?: string}
}
```

`bundlesMonitoring.urlTemplate` allows to define parametrized template of url for external monitoring dashbord of a tablet cell bundle.
If defined then `${title} ?? 'Monitoring'` tab will be present as a link generated from the template on a page of a pool.
The template supports following parameters: `{ytCluster}`, `{ytTabletCellBundle}`. All the parameters are optional and will be replaced with corresponiding values.
Example of usage:

```js
{
  uiSettings: {
    bundlesMonitoring: {
      urlTemplate: 'https://my.monitoring.service/bundles?cluster={ytCluster}&bundle={ytTabletCellBundle}',
      title: 'My monitoring',
    },
  },
};
```

##### `uiSettings.operationsMonitoring`

```ts
{
  operationsMonitoring: {
    urlTemplate: string;
  }
}
```

`operationsMonitoring.urlTemplate` allows to define parametrized template of url for external monitoring dashbord of an operation.
If defined then `'Monitoring'` tab will be present for current operation and the contend will be defined as a list
of generated urls from the templates for each pair of pool and pool-tree involved to the operation.
The template support following parameters:

- `{ytCluster}`
- `{ytOperationId}`
- `{ytPool}`
- `{ytPoolTree}`
- `{ytSlotIndex}`
- `{fromTimeMs}`
- `{toTimeMs}`

all the parameters are oprional and will be replaced with corresponiding values.
Example of usage:

```js
{
  uiSettings: {
    operationsMonitoring: {
      urlTemplate:
        'https://my.monitoring.service/operations?cluster={ytCluster}&ytOperationId={ytOperationId}&pool={ytPool}&poolTree={ytPoolTree}&from={fromTimeMs}&to={toTimeMs}',
    },
  },
};
```

### DQ cliques

DQ and CHYT use the same clique pages, with separate Strawberry controllers,
favourites and list settings. To enable the DQ navigation item, set
`//sys/@ui_config/dq_controller_base_url` to the DQ Strawberry endpoint reachable
from the UI server. For a reverse proxy that routes by the HTTP Host header, also
set `dq_controller_host`. CHYT continues to use `chyt_controller_base_url`.

`//sys/@ui_config/dq_clique_speclet_defaults` is an optional map of deployment
settings for the creation dialog. It uses the controller's nested speclet format;
legacy flat fields such as `yt_user`, `worker_capacity` and `grpc_port` are not
converted automatically. For example:

```yson
{
    instance_count = 1;
    cpu_limit = 2;
    memory_limit = 8589934592;
    pool = "dq";
    pool_trees = ["default"];
    coordinator = {
        proxy_address = "my-cluster.example.com";
        cluster_name = "my-cluster";
        prefix = "//sys/dq";
        user = "dq-user";
    };
    backend = {worker_capacity = 5;};
    service = {log_level = "INFO";};
}
```

The form takes resource bounds and defaults from `describe_default_options`.
Values in `dq_clique_speclet_defaults` initialize the editable resource, pool and
user fields; other deployment fields are preserved. Application settings belong
under `service`, `coordinator`, `backend` and `scheduler`. Omitted settings use
controller/runtime defaults, including ports. Start is enabled initially and
requires a pool.

The YT token must belong to the selected YT user. It is sent separately as
`secrets.YT_TOKEN`, while the user is stored in `speclet_options.coordinator.user`.
Do not put tokens, token files, vault references or secrets in cluster defaults
or the additional speclet configuration.

An installation can provide `UIFactory.parseCliqueOptionsYson` to enable the
optional YSON editor. Its map is merged recursively into deployment defaults;
lists and scalar values replace defaults. The explicit form fields take
precedence over this map. Parsing failures must not expose the submitted text.

The DQ Monitoring tab is available when an installation supplies
`UIFactory.getMonitoringComponentForDq`. The component receives `cluster` and `alias`. DQ does not display CHYT query-log
links.

## AI chat

See [AI chat configuration](ai-chat.md) for backend requirements, authentication, and setup.
