import {type YTError} from '../@types/types';

import {type RawJob} from '../ytsaurus-ui.ui/types/operations/job';
import {type AppLang, type DescribedSettings, type Stage} from './constants/settings-types';
import {type UISettings} from './ui-settings';
import {type CheckPermissionResult} from './utils/check-permission';

export type MajorMinorPatch = `${number}.${number}.${number}`;
export type RawVersion = `${MajorMinorPatch}-${string}` | '';

export type AuthWay = 'oauth' | 'passwd';

export interface YTConfig {
    clusters: Record<string, ClusterConfig>;
    cluster: string;
    isLocalCluster?: boolean;
    parameters: {
        interface: {
            version: string;
        };
        login: string;
        version: RawVersion;
        authWay?: AuthWay;
    };
    environment?: 'development' | 'production' | 'farm' | 'localmode';
}

export interface ClusterUiConfig {
    enable_per_bundle_tablet_accounting?: boolean;
    enable_per_account_tablet_accounting?: boolean;
    per_bundle_accounting_help_link?: string;
    enable_maintenance_api_nodes?: boolean;
    enable_maintenance_api_proxies?: boolean;
    chyt_controller_base_url?: string;
    dq_controller_base_url?: string;
    livy_controller_base_url?: string;
    query_tracker_default_aco?: Record<Stage, string>;
    job_trace_url_template?: {
        title: string;
        url_template: string;
        enforce_for_trees?: Array<string>;
    };
    operation_performance_url_template?: {
        title: string;
        url_template: string;
    };
    tablet_errors_base_url?: string;
    job_log_viewer_base_url?: string;
    job_log_viewer_tvm_key?: 'jobLog' | 'jobLogTest';

    ui_settings?: Partial<UISettings>;
}

export type CypressNodeRaw<AttributesT extends Record<string, unknown>, ValueT> =
    ValueT | CypressNode<AttributesT, ValueT>;

export type CypressNode<AttributesT extends Record<string, unknown>, ValueT> = {
    $attributes: AttributesT;
    $value: ValueT;
};

export type CypresNodeValue<T> = T extends {$value: unknown} ? T['$value'] : T;

export type AnnotateWithTypes<T extends Object> = T extends undefined
    ? undefined
    : T extends Array<infer Item>
      ? Array<AnnotateWithTypes<Item>>
      : T extends Record<string, unknown>
        ? {[K in keyof T]: AnnotateWithTypes<T[K]>}
        : {$type: string; $value: unknown};

export type BatchResults<T extends Array<any>> = [...BatchFirst<T>, ...BatchRest<T>];

export type BatchFirst<T extends Array<any>> = T extends [first: infer F, ...rest: any]
    ? [BatchResultsItem<F>]
    : [];
export type BatchRest<T extends Array<any>> = T extends [first: any, ...rest: infer R]
    ? BatchResults<R>
    : [];

export interface BatchResultsItem<T = unknown> {
    error?: YTError;
    output?: T;
}

export type ClusterTheme =
    | 'grapefruit'
    | 'bittersweet'
    | 'sunflower'
    | 'grass'
    | 'mint'
    | 'aqua'
    | 'bluejeans'
    | 'lavander'
    | 'pinkrose'
    | 'lightgray'
    | 'mediumgray'
    | 'darkgray'
    | 'dornyellow'
    | 'rubber'
    | 'electricviolet';

export type ClusterConfigEnvironment =
    'development' | 'production' | 'prestable' | 'testing' | 'localmode';

export interface ClusterConfig {
    id: string;
    name: string;
    theme: ClusterTheme;
    environment: ClusterConfigEnvironment;
    group?: string;
    primaryMaster?: {
        cellTag: number;
    };
    infra?: {
        preset: string;
        serviceId: number;
        environmentId: number;
        dataCenters?: Array<string>;
    };
    proxy: string;
    /**
     * if defined it will be used instead of `proxy`-field for some direct
     * heavy url/commands like: read_table, write_table, get-job-stderr, ...
     * the field should be used only from browser.
     * It might be useful to provide `YTCoreConfig.authCookieDomain`.
     */
    externalProxy?: string;

    hwOrder?: unknown;

    authentication?: 'none' | 'basic' | 'domain';
    secure?: boolean;
    description?: string;

    urls?: {
        icon: string;
        icon2x: string;
        iconbig?: string;
    };

    /**
     * Allows to override default title and text on login page, accepts HTML string.
     */
    loginPageSettings?: {
        title?: string;
        text?: string;
    };

    operationPageSettings?: {
        disableOptimizationForYTFRONT2838: boolean;
    };

    disableHeavyProxies?: boolean;

    uiSettings?: Partial<Pick<UISettings, 'uploadTableExcelBaseUrl' | 'exportTableBaseurl'>>;
}

export interface SubRequest<K extends string, T extends BaseBatchParams> {
    command: K;
    parameters: T;
    setup?: unknown;
}

export type SetSubRequest<K extends string, T extends BaseBatchParams, V> = SubRequest<K, T> & {
    input: V;
};

export interface OperationIdParams {
    operation_id: string;
}

export interface PatchOperationSpecParams extends OperationIdParams {
    patches: Array<{
        path: string;
        value: unknown;
    }>;
}

export interface UpdateOperationParametersParams extends OperationIdParams {
    _parameters: {
        scheduling_options_per_pool_tree: Record<string, unknown>;
    };
}

export interface BaseBatchParams {
    transaction_id?: string;
    ui_marker?: string;
    read_from?: 'cache';
    disable_per_user_cache?: boolean;
    suppress_transaction_coordinator_sync?: boolean;
    suppress_upstream_sync?: boolean;
}

export interface PathParams extends BaseBatchParams {
    path: string;
    output_format?:
        | 'json'
        | {
              $value: 'json';
              $attributes: {
                  encode_utf8?: 'true' | 'false';
                  annotate_with_types?: boolean;
                  stringify?: boolean;
              };
          };
}

export interface SelectRowsParams {
    query: string;
    timestamp?: number;

    dump_error_into_response?: boolean;
    omit_inaccessible_columns?: boolean;
    omit_inaccessible_rows?: boolean;

    output_format: ReadTableOutputFormat;
}

export interface SelectRowsResponse<
    RowT extends Record<string, unknown> = Record<string, unknown>,
> {
    rows: Array<RowT>;
    all_column_names: Array<string>;
    incomplete_all_column_names: 'false' | 'true';
    incomplete_columns: 'false' | 'true';
    yql_type_registry: Array<unknown>;
}

export interface GetParams extends PathParams {
    // see more details https://nda.ya.ru/t/OkgJ1bMg6WtqEf
    attributes?: Array<string> | {keys: Array<string>; paths: Array<string>};
    fields?: Array<string>;
    max_size?: number;
}

export interface ExecuteBatchParams extends BaseBatchParams {
    requests: Array<BatchSubRequest>;
}

export interface CopyMoveParams extends BaseBatchParams {
    source_path: string;
    destination_path: string;
    preserve_account?: boolean;
}

export interface MergeParams extends BaseBatchParams {
    spec: {
        input_table_paths: Array<string>;
        output_table_path: string;
        force_transform?: boolean;
        sorted?: {mode: 'sorted'};
    };
}

export interface CheckPermissionParams extends BaseBatchParams {
    user: string;
    path: string;
    permission: YTPermissionType;
    columns?: Array<string>;
    vital?: boolean;
}

export interface CheckPermissionResponse extends CheckPermissionResult {
    columns?: Array<CheckPermissionResult>;
}

export interface TransferPoolQuotaParams extends BaseBatchParams {
    source_pool: string;
    destination_pool: string;
    pool_tree: string;
    resource_delta: unknown;
}

export interface CheckAclParams extends BaseBatchParams {
    acl: Array<{
        permissions: Array<YTPermissionType>;
        subjects: Array<string>;
        action: 'allow';
    }>;
    user: string;
    permission: YTPermissionType;
}

export interface GetQueryParams extends BaseBatchParams {
    query_id: string;
    stage?: string;
}

export interface GetQueryResultParams extends GetQueryParams {
    result_index: number;
}

export type YTPermissionType =
    | 'administer'
    | 'create'
    | 'read'
    | 'full_read'
    | 'write'
    | 'use'
    | 'manage'
    | 'modify_children'
    | 'mount'
    | 'remove'
    | 'register_queue_consumer';

export interface AddMaintenanceParams extends BaseBatchParams {
    component: 'cluster_node' | 'http_proxy' | 'rpc_proxy';
    address: string;
    comment?: string;
    type:
        | 'ban'
        | 'disable_scheduler_jobs'
        | 'disable_write_sessions'
        | 'disable_tablet_cells'
        | 'decommission';
}

export interface RemoveMaintenanceParams extends AddMaintenanceParams {
    mine: boolean;
}

export interface AddMembersParams extends BaseBatchParams {
    group: string;
    member: string;
}

export interface RemoveMembersParams extends BaseBatchParams {
    group: string;
    member: string;
}

export interface ListJobsParameters {
    operation_id: string;

    state?: JobState;
    type?: string;
    address?: string;
    monitoring_descriptor?: string;
    with_stderr?: boolean;
    with_monitoring_descriptor?: boolean;
    with_fail_context?: boolean;
    with_spec?: boolean;
    with_competitors?: boolean;
    with_interruption_info?: boolean;
    sort_field?: 'none' | string;
    sort_order?: 'ascending' | 'descending';
    task_name?: string;

    offset?: number;
    limit?: number;

    operation_incarnation?: string;

    attributes?: Array<string>;
}

export interface GetJobParameters {
    operation_id: string;
    job_id: string;
}
type QueriesListRequestParams = {
    limit?: number;
    output_format?: string;
    is_tutorial?: string;
    user?: string;
    engine?: string;
    filter?: string;
    state?: string;
    tutorial_filter?: boolean;
    use_full_text_search?: boolean;
};

export type ListQueriesParams = ApiMethodParams<QueriesListRequestParams> & {
    stage?: string;
};

export interface ListJobsResponse {
    archive_job_count: number;
    continuation_token: string;
    controller_agent_job_count: number;
    cypress_job_count: number;
    errors: Array<YTError>;
    type_coutns: Record<string, number | undefined>;
    state_counts: Record<string, number | undefined>;

    jobs: Array<ListJobsItem>;
}

type InheritedFromRawJob = Pick<
    RawJob,
    | 'address'
    | 'archive_state'
    | 'finish_time'
    | 'is_stale'
    | 'job_competition_id'
    | 'has_competitors'
    | 'has_spec'
    | 'start_time'
    | 'state'
    | 'type'
    | 'pool_tree'
>;

type MissingKeysFromRawJob = Exclude<keyof RawJob, keyof InheritedFromRawJob>;
type MissingFromRawJob = Partial<Record<MissingKeysFromRawJob, undefined>>;

type JobCompetitionId = ListJobsItem['job_competition_id'];

export type ListJobsItem = InheritedFromRawJob &
    MissingFromRawJob & {
        controller_state: string;
        id: string;
        job_cookie: number;
        probing_job_competition_id: string;
        progress: number;
        task_name: string;
        fail_context_size?: number;
        stderr_size?: number;
        input_paths?: Array<unknown>;
        brief_statistics: CypressNode<
            {timestamp: string},
            Record<
                | 'job_proxy_cpu_usage'
                | 'output_pipe_idle_time'
                | 'processed_input_compressed_data_size'
                | 'processed_input_data_weight'
                | 'processed_input_row_count'
                | 'processed_input_uncompressed_data_size'
                | 'processed_output_compressed_data_size'
                | 'processed_output_uncompressed_data_size',
                number | undefined
            >
        >;
        operation_incarnation?: string;
    };

export type OperationType =
    | 'map'
    | 'merge'
    | 'reduce'
    | 'join_reduce'
    | 'map_reduce'
    | 'sort'
    | 'erase'
    | 'remote_copy'
    | 'vanilla';

export interface RegisterQueueConsumerParams extends BaseBatchParams {
    vital: boolean;
    queue_path: CypressNodeRaw;
    consumer_path: CypressNodeRaw;
}

export interface ListOperationsParams extends BaseBatchParams {
    pool?: string;
    pool_tree?: string;
    limit?: number;
    user?: string;
    state?: string;
}

export type UnregisterQueueConsumerParams = Omit<RegisterQueueConsumerParams, 'vital'>;

export interface AlterReplicationCardParams {
    replication_card_id: string;
    enable_replicated_table_tracker: boolean;
}

export type BatchSubRequest =
    | SubRequest<'transfer_pool_resources', TransferPoolQuotaParams>
    | SubRequest<'mount_table' | 'unmount_table' | 'freeze_table' | 'unfreeze_table', PathParams>
    | SubRequest<'check_permission', CheckPermissionParams>
    | SetSubRequest<'set', PathParams, any>
    | SubRequest<'remove', PathParams>
    | SubRequest<'get' | 'list', GetParams>
    | SubRequest<'exists', PathParams>
    | SubRequest<'copy' | 'move', CopyMoveParams>
    | SubRequest<'merge', MergeParams>
    | SubRequest<'execute_batch', ExecuteBatchParams>
    | SubRequest<'check_permission_by_acl', CheckAclParams>
    | SubRequest<'get_query', GetQueryParams>
    | SubRequest<'get_query_result', GetQueryResultParams>
    | SubRequest<'add_maintenance', AddMaintenanceParams>
    | SubRequest<'remove_maintenance', RemoveMaintenanceParams>
    | SubRequest<'add_member', AddMembersParams>
    | SubRequest<'remove_member', RemoveMembersParams>
    | SubRequest<'list_jobs', ListJobsParameters>
    | SubRequest<'list_operations', ListOperationsParams>
    | SubRequest<'register_queue_consumer', RegisterQueueConsumerParams>
    | SubRequest<'unregister_queue_consumer', UnregisterQueueConsumerParams>
    | SubRequest<'list_queries', ListQueriesParams>
    | SubRequest<'get_job', GetJobParameters>;

export type OutputFormat =
    | {
          $value: 'json';
          $attributes: {
              encode_utf8?: 'true' | 'false';
          };
      }
    | {
          $value: 'web_json';
          $attributes: {
              field_weight_limit?: number;
          };
      }
    | {
          $value: 'json';
          $attributes: {
              stringify: boolean;
              annotate_with_types: boolean;
          };
      }
    | 'json';

export interface SettingsConfig {
    data: Partial<DescribedSettings>;
    meta: {
        useRemoteSettings: boolean;
        errorMessage: any;
    };
}

export interface ConfigData {
    configurationErrors?: Array<YTError<{attributes?: object}>>;
    userSettingsCluster?: string;
    settings: SettingsConfig;
    ytApiUseCORS?: boolean;
    uiSettings?: UISettings;
    metrikaCounterId?: number;
    allowPasswordAuth?: boolean;
    allowOAuth?: boolean;
    oauthButtonLabel?: string;
    allowUserColumnPresets?: boolean;
    odinPageEnabled: boolean;
    allowTabletErrorsAPI: boolean;
    allowPrometheusDashboards: boolean;
    appLangs?: Array<{value: AppLang; content: string}>;
}

export type PipelineParams = {
    pipeline_path: string;
    output_format?: 'web_json';
    spec_path?: string;
};

export type TableParams = {
    path: string;
};

export type Int64 = string | number | {$type: 'int64'; $value: string};

/** JSON Schema returned by the Flow controller for one pipeline. */
export type FlowDynamicSpecSchema = {
    type?: string | string[];
    properties?: Record<string, FlowDynamicSpecSchema>;
    additionalProperties?: FlowDynamicSpecSchema;
    items?: FlowDynamicSpecSchema | FlowDynamicSpecSchema[];
    anyOf?: FlowDynamicSpecSchema[];
    allOf?: FlowDynamicSpecSchema[];
    definitions?: Record<string, FlowDynamicSpecSchema>;
    $ref?: string;
    'x-flow-removable'?: boolean;
};

export type FlowDynamicSpecPatchChange = {path: string; value: unknown};

export type FlowPatchOwnership = {owner?: string; issue?: string};
export type FlowPatchNotifications = {
    publish_changes: boolean;
    reminder_age_days?: number;
    recipient?: string;
    reminder_issue?: string;
};

export type FlowDynamicSpecPatch = FlowPatchOwnership & {
    created_at?: string;
    patch_id: Int64;
    timestamp: string;
    comment?: string;
    zero_diff?: boolean | null;
    author?: string | null;
    commit_url?: string | null;
    revision_url?: string | null;
    changes: Array<FlowDynamicSpecPatchChange>;
};

export type FlowDynamicSpecBlame = Record<
    string,
    Pick<
        FlowDynamicSpecPatch,
        'patch_id' | 'timestamp' | 'comment' | 'author' | 'commit_url' | 'revision_url'
    >
>;

export type ExpectedVersion = {
    expected_version?: Int64;
};

export type GetPipelineStateData =
    'Unknown' | 'Stopped' | 'Paused' | 'Working' | 'Draining' | 'Pausing' | 'Completed';

export type GetFlowViewData = {
    execution_spec: {
        layout: {
            value: {
                jobs: Record<FlowViewJobId, FlowViewJobInfo>;
                partitions: Record<FlowViewPartitionId, FlwoViewPartitionInfo>;
            };
        };
    };
    workers: Record<FlowViewWorkerId, FlowViewWorkerInfo>;
};

type FlowViewJobId = string;
type FlowViewPartitionId = string;
type FlowViewWorkerId = string;

export type FlwoViewPartitionInfo = {
    computation_id: FlowViewPartitionId;
    lower_key: Array<unkonwn>;
    upper_key: Arary<unknown>;
    parameters: unknown;
    partition_id: string;
    state: 'executing';
    state_epoch: number;
    state_timestamp: string;
    current_job_id?: FlowViewJobId;
};

export type FlowViewJobInfo = {
    job_id: FlowViewJobId;
    lease_id: string;
    partition_id: FlowViewPartitionId;
    worker_address: string;
    worker_incarnation_id: string;
};

export type FlowViewWorkerInfo = {
    address: FlowViewWorkerId;
};

export type YqlEnginesInfo = {
    available_yql_versions: string[];
    default_yql_ui_version: string;
    supported_features?: {
        declare_params?: boolean;
        multiple_full_results?: boolean;
        yql_runner?: boolean;
    };
};

export type SpytEnginesInfo = {
    clusters: string[];
    default_settings?: {
        connect?: {
            executor_cores?: number;
            executor_memory: string;
            num_executors: number;
            spark_conf?: {
                'spark.ytsaurus.network.project'?: string;
            };
        };
    };
};

export type GetQueryTrackerInfoResponse = {
    cluster_name: string;
    access_control_objects: string[];
    query_tracker_stage: string;
    supported_features: {
        access_control: boolean;
        multiple_aco?: boolean;
        tutorials?: boolean;
        new_search?: boolean;
        new_search_on_proxies?: boolean;
    };
    clusters?: Array<string>;
    engines_info?: {
        yql?: YqlEnginesInfo;
        spyt?: SpytEnginesInfo;
    };
};

export type FlowExecuteTypes = {
    'cancel-pipeline-dynamic-spec-patch': {
        ParamsType: {
            flow_command: 'cancel-pipeline-dynamic-spec-patch';
            pipeline_path: string;
            input_format?: unknown;
            output_format?: 'web_json';
        };
        BodyType: {body: {patch: Int64; expected_version: Int64}};
        ResponseType: {version: Int64};
    };
    'restore-pipeline-dynamic-spec-patch': {
        ParamsType: {
            flow_command: 'restore-pipeline-dynamic-spec-patch';
            pipeline_path: string;
            input_format?: unknown;
            output_format?: 'web_json';
        };
        BodyType: {body: {patch: Int64; expected_version: Int64}};
        ResponseType: {version: Int64};
    };
    'preview-cancel-pipeline-dynamic-spec-patch': {
        ParamsType: {
            flow_command: 'preview-cancel-pipeline-dynamic-spec-patch';
            pipeline_path: string;
            input_format?: unknown;
            output_format?: 'web_json';
        };
        BodyType: {body: {patch: Int64; expected_version: Int64}};
        ResponseType: {version: Int64; before: unknown; after: unknown};
    };
    'patch-pipeline-dynamic-spec': {
        ParamsType: {
            flow_command: 'patch-pipeline-dynamic-spec';
            pipeline_path: string;
            input_format?: unknown;
            output_format?: 'web_json';
        };
        BodyType: {
            body: FlowPatchOwnership &
                (
                    | {
                          set_path: string;
                          set_value: unknown;
                          comment: string;
                          patch?: Int64;
                          expected_version: Int64;
                      }
                    | {
                          set_changes: Array<FlowDynamicSpecPatchChange>;
                          comment: string;
                          patch?: Int64;
                          expected_version: Int64;
                      }
                    | {patch: Int64; comment: string; expected_version: Int64}
                );
        };
        ResponseType: {version: Int64; patch_id: Int64};
    };
    'reset-pipeline-dynamic-spec': {
        ParamsType: {
            flow_command: 'reset-pipeline-dynamic-spec';
            pipeline_path: string;
            input_format?: unknown;
            output_format?: 'web_json';
        };
        BodyType: {body: {expected_version: Int64}};
        ResponseType: {version: Int64};
    };
    'get-pipeline-patch-notifications': {
        ParamsType: {
            pipeline_path: string;
            flow_command: 'get-pipeline-patch-notifications';
            output_format?: 'web_json';
        };
        BodyType: {body?: undefined};
        ResponseType: {version: Int64; settings: FlowPatchNotifications | null};
    };
    'set-pipeline-patch-notifications': {
        ParamsType: {
            pipeline_path: string;
            flow_command: 'set-pipeline-patch-notifications';
            input_format?: unknown;
            output_format?: 'web_json';
        };
        BodyType: {body: {expected_version: Int64; settings: FlowPatchNotifications}};
        ResponseType: {version: Int64};
    };
    'get-supported-features': {
        ParamsType: {
            pipeline_path: string;
            flow_command: 'get-supported-features';
            output_format?: 'web_json';
        };
        BodyType: {body?: undefined};
        ResponseType: string[];
    };
    'get-pipeline-dynamic-spec-schema': {
        ParamsType: {
            pipeline_path: string;
            flow_command: 'get-pipeline-dynamic-spec-schema';
            output_format: 'json';
        };
        BodyType: {body?: undefined};
        ResponseType: FlowDynamicSpecSchema;
    };
    'get-pipeline-dynamic-spec': {
        ParamsType: {
            pipeline_path: string;
            flow_command: 'get-pipeline-dynamic-spec';
            output_format?: 'web_json';
        };
        BodyType: {body: {view: 'effective' | 'base'; blame?: boolean}};
        ResponseType: {version: Int64; spec: unknown; blame?: FlowDynamicSpecBlame};
    };
    'get-pipeline-dynamic-spec-patches': {
        ParamsType: {
            pipeline_path: string;
            flow_command: 'get-pipeline-dynamic-spec-patches';
            output_format?: 'web_json';
        };
        BodyType: {body?: {canceled?: boolean}};
        ResponseType: {version: Int64; patches: FlowDynamicSpecPatch[]};
    };
    'describe-computation': {
        ParamsType: {
            flow_command: 'describe-computation';
            pipeline_path: string;
        };
        BodyType: {
            body?: {computation_id: string};
        };
        ResponseType: FlowComputationDetailsType;
    };
    'describe-computations': {
        ParamsType: {
            flow_command: 'describe-computations';
            pipeline_path: string;
        };
        BodyType: {body?: undefined};
        ResponseType: FlowDescribeComputationsData;
    };
    'get-flow-view': {
        ParamsType: {
            flow_command: 'get-flow-view';
            pipeline_path: string;
        };
        BodyType: {
            body?: {path?: string; cache?: boolean};
        };
        /**
         * The response is a subtree of the flow view defined by |path|.
         * The type describes `/feedback/partition_job_statuses`, the only path used by the UI.
         */
        ResponseType: Record<FlowViewPartitionId, FlowViewPartitionJobStatus>;
    };
    'describe-partition': {
        ParamsType: {
            flow_command: 'describe-partition';
            pipeline_path: string;
        };
        BodyType: {
            body?: {partition_id: string};
        };
        ResponseType: FlowPartitionDetailsType;
    };
    'describe-pipeline': {
        ParamsType: {
            flow_command: 'describe-pipeline';
            pipeline_path: string;
        };
        BodyType: {
            body?: {status_only?: boolean};
        };
        ResponseType: FlowDescribePipelineData;
    };
    'describe-worker': {
        ParamsType: {
            flow_command: 'describe-worker';
            pipeline_path: string;
        };
        BodyType: {
            body?: {worker: string};
        };
        ResponseType: FlowWorkerDetailsType;
    };
    'describe-workers': {
        ParamsType: {
            flow_command: 'describe-workers';
            pipeline_path: string;
        };
        BodyType: {body?: undefined};
        ResponseType: FlowDescribeWorkersData;
    };
    'update-worker': {
        ParamsType: {
            flow_command: 'update-worker';
            pipeline_path: string;
        };
        BodyType: {
            body: {worker: string; banned: boolean};
        };
        ResponseType: unknown;
    };
    'kill-worker': {
        ParamsType: {
            flow_command: 'kill-worker';
            pipeline_path: string;
        };
        BodyType: {
            body: {worker: string};
        };
        ResponseType: unknown;
    };
    'read-states': {
        ParamsType: {
            flow_command: 'read-states';
            pipeline_path: string;
            input_format: unknown;
            output_format: unknown;
        };
        BodyType: {
            body: FlowReadStatesBody;
        };
        ResponseType: unknown;
    };
    'delete-states': {
        ParamsType: {
            flow_command: 'delete-states';
            pipeline_path: string;
            input_format: unknown;
        };
        BodyType: {
            body: FlowDeleteStatesBody;
        };
        ResponseType: FlowDeleteStatesResponse;
    };
};

export type FlowViewNodePerformanceMetrics = {
    cpu_usage_current?: number;
    cpu_usage_30s?: number;
    cpu_usage_10m?: number;
    memory_usage_current?: number;
    memory_usage_30s?: number;
    memory_usage_10m?: number;
};

/** A key of the input stream with its fraction of the input of the partition. */
export type FlowViewHeavyHitter = [ratio: number, key: unknown];

export type FlowViewInputStreamMetrics = {
    messages_per_second?: number;
    bytes_per_second?: number;
    heavy_hitters?: Array<FlowViewHeavyHitter>;
};

export type FlowViewPartitionJobStatus = {
    current_job_id?: FlowViewJobId;
    current_job_status?: {
        performance_metrics?: FlowViewNodePerformanceMetrics;
        input_metrics?: {global?: FlowViewInputStreamMetrics};
    } | null;
};

export type Uint64 = string | number | {$type: 'uint64'; $value: string};

export type FlowAnnotatedInteger = Exclude<Int64 | Uint64, string | number>;

type FlowSpecNode<T> = CypressNodeRaw<Record<string, unknown>, T>;

export type FlowKeyColumn = {
    name: string;
    type: string;
    expression?: string;
    required?: boolean;
};

export type FlowGroupBySchema = FlowSpecNode<Array<FlowKeyColumn>>;

export type FlowStateJoinSpec = {
    key_schema_override?: FlowGroupBySchema;
    key_provider_streams?: FlowSpecNode<Array<string>>;
};

export type FlowExternalStateJoinerSpec = {
    join_on?: FlowSpecNode<FlowStateJoinSpec>;
    parameters?: unknown;
};

export type FlowStaticSpecComputation = {
    group_by_schema?: FlowGroupBySchema;
    external_state_managers?: Record<string, unknown>;
    external_state_joiners?: FlowSpecNode<
        Record<string, FlowSpecNode<FlowExternalStateJoinerSpec>>
    >;
    heavy_hitters?: unknown;
};

export type FlowStaticSpec = {
    computations?: Record<string, FlowStaticSpecComputation>;
};

export type FlowStateTarget = 'all' | 'key_state' | 'partition_state' | 'external_key_state';

export type FlowStateAccessBody = {
    computation_id?: string;
    partition_id?: string;
    key?: unknown;
    name?: string;
    target?: FlowStateTarget;
};

export type FlowReadStatesBody = FlowStateAccessBody & {limit?: number};
export type FlowDeleteStatesBody = FlowStateAccessBody & {force?: boolean; commit?: boolean};

export type FlowKeyStateRow = {
    computation_id: string;
    key: unknown;
    states: Record<string, unknown>;
};

export type FlowPartitionStateRow = {
    computation_id?: string;
    partition_id: string;
    states: Record<string, unknown>;
};

export type FlowReadStatesResponse = {
    key_states?: Array<FlowKeyStateRow>;
    partition_states?: Array<FlowPartitionStateRow>;
    external_key_states?: Array<FlowKeyStateRow>;
    joined_external_key_states?: Array<FlowKeyStateRow>;
    errors?: Array<string>;
};

export type FlowMatchedStatesBucket = {
    total: number;
    details?: Record<string, Record<string, number>>;
};

export type FlowDeleteStatesResponse = {
    committed?: boolean;
    matched_states?: {
        key_states?: FlowMatchedStatesBucket;
        partition_states?: FlowMatchedStatesBucket;
        external_key_states?: FlowMatchedStatesBucket;
    };
    errors?: Array<string>;
};

export type FlowPartitionDetailsType = FlowComputationPartitionType & {
    previous_rebalancing_instant: string;

    previous_job_fail_instant: string;
    messages?: Array<FlowMessageType>;
    last_retryable_error_instant: string;
};

export type FlowComputationDetailsType = FlowComputationType & {
    partitions: Array<FlowComputationPartitionType>;
    performance_metrics: Record<string, FlowComputationPerformanceMetrics>;
    partition_with_error_by_time_and_type?: Record<
        '1m' | '5m' | '30m',
        FlowComputationPartitionErrorsStats
    >;
};

export type FlowComputationPartitionErrorsStats = {
    restart_because_fail: FlowComputationPartitionErrorsStatsItem;
    restart_because_rebalancing: FlowComputationPartitionErrorsStatsItem;
    has_retryable_errors: FlowComputationPartitionErrorsStatsItem;
    total_with_problems: FlowComputationPartitionErrorsStatsItem;
};
export type FlowComputationPartitionErrorsStatsItem = {count: number; example_partition?: string};

export type FlowComputationPartitionType = {
    bytes_per_second: number;
    computation_id: string;
    cpu_usage: number;
    current_job_id: string;
    current_worker_address: string;
    current_worker_incarnation_id: stringF;
    memory_usage: number;
    messages_per_second: number;
    partition_id: string;
    state: FlowPartitionStateType;
    job_state: FlowPartitionJobStateType;
    status: FlowNodeStatusType;
    lower_key: string;
    upper_key: string;
    tracing_address: string;
    key_or_range: string;
    lexicographically_serialized_key_or_range: string;
};

export type FlowComputationPerformanceMetrics = {
    bytes_per_second: number;
    cpu_usage: number;
    memory_usage: number;
    messages_per_second: 0;
    bytes_per_second_example_partition?: string;
    cpu_usage_example_partition?: string;
    memory_usage_example_partition?: string;
    messages_per_second_example_partition?: string;
};

export type FlowDescribeWorkersData = {
    workers: Array<FlowWorkderData>;
};

export type FlowWorkerDetailsType = FlowWorkerData & {};

export type FlowWorkerData = {
    name: string;
    rpc_address: string;
    banned: boolean;
    bytes_per_second: number;
    cpu_usage: number;
    worker_groups?: Array<unknown>;
    incarnation_id: string;
    memory_usage: number;
    messages_per_second: number;
    monitoring_address: string;
    register_time: string;
    status: FlowNodeStatusType;
    messages: Array<FlowMessageType>;
    deploy_address: string;
    backtrace_address: string;
    partitions: Array<FlowComputationPartitionType>;
    flamegraph_address: string;
    remote_shell_command?: string;
};

export type FlowDescribeComputationsData = {
    computations: Array<FlowComputationType>;
};

export type FlowExecuteCommand = keyof FlowExecuteTypes;

type ComputationId = string;
type StreamId = string;
type SinkId = string;
type SourceId = string;

export type FlowDescribePipelineData = {
    computations: Record<ComputationId, FlowComputationType>;
    // All elements are always linked with computation, every stream belong to a computaion
    streams: Record<StreamId, FlowStream>;

    // A sink has incoming connection from an element of computation.output_streams
    sinks: Record<SinkId, FlowSink>;
    // A sources has outgouing connection to a computation or to a computation.input_streams
    sources: Record<SourceId, FlowSink>;

    // Edges that are not implied by the pipeline topology
    edges?: Array<FlowGraphEdge>;

    messages?: Array<FlowMessageType>;
};

export type FlowGraphEdge = {
    from: string;
    to: string;
    // 'data_channel': `from` (a sink or a computation) produces the data that `to` (a source or a key-visitor
    // stream) reads, e.g. through a queue or a state table; when `from` is the computation of the key-visitor
    // stream `to`, the stream visits the computation's own state
    kind: 'data_channel' | (string & {});
    // e.g. "yt:primary://home/queue"
    label?: string;
};

export type FlowNodeBase = {
    id: string;
    name: string;
    status: FlowNodeStatusType;

    description?: string;
    messages?: Array<FlowMessageType>;
};

export type FlowMessageType = {level: FlowNodeStatusType} & (
    | {text?: string; yson?: unknown; error?: never; markdown_text?: never}
    | {text?: string; yson?: never; error?: YTError; markdown_text?: never}
    | {text?: string; yson?: never; error?: never; markdown_text?: string}
);

export type FlowComputationType = FlowNodeBase &
    FlowComputationStreams & {
        class_name: string;
        highlight_cpu_usage?: boolean;
        hightlight_memory_usage?: boolean;

        cpu_usage: number;
        memory_usage: number;

        partitions_stats?: {
            count: number;
            count_by_state?: Record<FlowPartitionStateType, number | undefined>;
        };
        group_by_schema_str: string;
        epoch_per_second: number;
    };

export type FlowExtendedStreamType = {
    backpressure_detected: boolean;
    completed: boolean;
    drained: boolean;
    messages: Array<FlowMessageType>;
    stream_graph_entity_id: string;
};

export type FlowPartitionStateType = 'completed' | 'executing' | 'transient' | 'interrupted';
export type FlowPartitionJobStateType = 'unknown' | 'recovering' | 'working' | 'stopped';

export type FlowNodeStatusType =
    'minimum' | 'trace' | 'debug' | 'info' | 'warning' | 'error' | 'alert' | 'fatal' | 'maximum';

export type FlowComputationstatus = 'info' | 'warning' | 'error';

export type FlowComputationStreams = Record<FlowComputationStreamType, Array<StreamId>> &
    Partial<Record<FlowComputationExtendedStreamTypes, Array<FlowExtendedStreamType>>>;

/**
 * - Elements of sources_streams/timer_streams/key_visitor_streams/output_streams should be grouped with their computation
 *   - the elements should have specific relative postion inside the group:
 *     - source_streams should be placed on the left-bottom area
 *     - output_streams should be placed on the right area
 *     - timer_streams should be placed on the bottom area
 *     - key_visitor_streams should be placed on the bottom area in the column to the right of timer_streams,
 *       or in place of timer_streams when there are none
 * - An item from input_streams is always an item of output_streams at least of one another block
 */

type FlowComputationStreamType =
    'input_streams' | 'output_streams' | 'source_streams' | 'timer_streams' | 'key_visitor_streams';

type FlowComputationExtendedStreamTypes =
    | 'extended_input_streams'
    | 'extended_output_streams'
    | 'extended_source_streams'
    | 'extended_timer_streams'
    | 'extended_key_visitor_streams';

export type FlowStream = FlowNodeBase & {
    bytes_per_second?: number;
    messages_per_second?: number;
    inflight_bytes?: number;
    inflight_rows?: number;
};

export type FlowSink = FlowNodeBase & {
    stream_id: StreamId;
};

export type ReadTableParameters = BaseBatchParams & {
    path: string;
    output_format: ReadTableOutputFormat;
    dump_error_into_response?: boolean;
    omit_inaccessible_columns?: boolean;
    table_reader?: {
        workload_descriptor?: {
            category?: string;
        };
    };
};

export type ReadTableOutputFormat =
    | 'web_json'
    | {
          $value: 'web_json';
          $attributes: {
              value_format?: 'yql';
              field_weight_limit?: number;
              string_weight_limit?: number;
              max_selected_column_count?: number;
              max_all_column_names_count?: number;
              column_names?: Array<string>;
          };
      };

type IncarnationSwitchReason =
    'job_aborted' | 'job_failed' | 'job_interrupted' | 'job_lack_after_revival';

export type ListOperationEventsParameters = {
    operation_id: string;
    event_type: string;
};

export type OperationEvent = {
    incarnation: string;
    timestamp: string;
    event_type: string;
    incarnation_switch_info: Record<string, unknown>;
    incarnation_switch_reason?: IncarnationSwitchReason;
};

export type ListOperationEventsResponse = Array<OperationEvent>;

export type SupportedFeatures = {
    cumulative_spec_patch?: boolean;
    compression_codecs?: Array<string>;
    erasure_codecs?: Array<string>;
    primitive_types?: Array<string>;
    operation_statistics_descriptions?: Record<string, {description?: string; unit?: string}>;
    require_password_in_authentication_commands?: boolean;
    query_memory_limit_in_tablet_nodes?: boolean;
};

export type CreateParams = {
    path?: string;
    type: string;
    recursive?: boolean;
    ignore_existing?: boolean;
    attributes?: Record<string, unknown>;
};

export type StartTransactionParams = {timeout?: number};

export type WriteFileParams = {
    path: string;
    compute_md5?: boolean;
    ping_ancestor_transactions?: boolean;
    transaction_id?: string;
};

export type TransactionIdParams = {transaction_id: string};

export type GetJobInputPathsParameters = {
    job_id: string;
    output_format?: OutputFormat;
};

export type GetOperationParams = {
    operation_id?: string;
    operation_alias?: string;
    include_runtime?: boolean;
    include_scheduler?: boolean;
    attributes?: string[];
    output_format?: OutputFormat;
};
