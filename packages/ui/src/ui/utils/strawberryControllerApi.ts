import axios, {type CancelToken} from 'axios';
import {wrapApiPromiseByToaster} from './utils';
import {type OptionsGroup} from '../containers/Dialog/df-dialog-utils';
import {QueryEngine} from '../../shared/constants/engines';
import i18n from './i18n';

export type WithResult<T> = {result: T};

export type CliqueFamily = 'chyt' | 'dq';

export type StrawberryListAttributes = keyof Required<StrawberryListResponseItem>['$attributes'];

export type StrawberryDescribeOptionsType = Array<OptionsGroup>;

export type StrawberryApi =
    | {
          action: 'describe';
          params: Record<string, never>;
          response: {
              commands: Array<{name: string; parameters?: Array<{name: string}> | null}>;
              clusters: Array<string>;
          };
      }
    | {
          action: 'list';
          params: {attributes?: Array<StrawberryListAttributes>};
          response: StrawberryListResponse;
      }
    | {action: 'start'; params: {alias: string; untracked?: boolean}; response: void}
    | {
          action: 'restart';
          params: {alias: string; force?: boolean};
          response: WithResult<StrawberryStatusResponse>;
      }
    | {action: 'stop'; params: {alias: string}; response: void}
    | {action: 'remove'; params: {alias: string}; response: void}
    | {
          action: 'create';
          params: {
              alias: string;
              speclet_options: {
                  active: boolean;
                  pool?: string;
                  instance_count: number;
                  instance_cpu?: number;
                  instance_total_memory?: number;
                  cpu_limit?: number;
                  memory_limit?: number;
                  pool_trees?: string[];
                  backend?: {worker_capacity?: number};
              };
          };
          response: void;
      }
    | {
          action: 'edit_options';
          params: {
              alias: string;
              options_to_set: Record<string, unknown>;
              options_to_remove: Array<string>;
          };
          response: void;
      }
    | {
          action: 'describe_options';
          params: {alias: string};
          response: WithResult<StrawberryDescribeOptionsType>;
      }
    | {
          action: 'describe_default_options';
          params: Record<string, never>;
          response: WithResult<StrawberryDescribeOptionsType>;
      }
    | {action: 'get_speclet'; params: {alias: string}; response: WithResult<unknown>}
    | {
          action: 'get_brief_info';
          params: {alias: string};
          response: WithResult<StrawberryStatusResponse>;
      };

export type StrawberryStatusResponse = {
    ctl_attributes: {
        instance_count?: number;
        total_cpu?: number;
        cpu_limit?: number;
        memory_limit?: number;
        total_memory?: number;
    };
    yt_operation: {
        id?: string;
        state?: string;
        start_time?: string;
        finish_time?: string;
    };
    state?: StrawberryCliqueStateType;
    health?: StrawberryCliqueHealthType;
    health_reason?: string;
    incarnation_index?: number;
    creator?: string;
    speclet_modification_time?: string;
    strawberry_state_modification_time?: string;
    stage?: string;

    pool?: string;
    error?: string;
};

export type StrawberryListResponse = WithResult<Array<StrawberryListResponseItem>>;

export type StrawberryListResponseItem = {
    $value: string;
    $attributes?: {
        pool?: string;
        creator?: string;
        creation_time?: string;
        health?: StrawberryCliqueHealthType;
        health_reason?: string;
        instance_count?: number;
        speclet_modification_time?: string;
        stage?: string;
        state?: StrawberryCliqueStateType;
        strawberry_state_modification_time?: string;
        total_cpu?: number;
        cpu_limit?: number;
        memory_limit?: number;
        total_memory?: number;
        yt_operation_id?: string;
        yt_operation_finish_time?: string;
        yt_operation_start_time?: string;
    };
};

export type StrawberryCliqueHealthType = 'good' | 'pending' | 'failed';
export type StrawberryCliqueStateType = 'active' | 'inactive' | 'untracked';

export type StrawberryApiType = <
    T extends StrawberryApi['action'] = never,
    ApiItem extends StrawberryApi & {action: T} = StrawberryApi & {action: T},
>(
    action: T,
    cluster: string,
    params: ApiItem['params'],
    props: {
        type?: CliqueFamily | 'spyt';
        cancelToken?: CancelToken;
        skipErrorToast?: boolean;
        successTitle?: string;
        isAdmin?: boolean;
    },
) => Promise<ApiItem['response']>;

const strawberryApi: StrawberryApiType = (
    action,
    cluster,
    params,
    {type, cancelToken, skipErrorToast, successTitle, isAdmin} = {},
) => {
    const query = isAdmin ? '?isDeveloper=true' : '';
    return wrapApiPromiseByToaster(
        axios.request({
            method: 'POST',
            url: `/api/strawberry/${type}/${cluster}/${action}${query}`,
            data: {
                params: {...params},
            },
            cancelToken,
        }),
        {
            toasterName: `clique-${action}`,
            skipSuccessToast: !successTitle,
            successTitle,
            skipErrorToast,
            errorTitle: i18n('alert_action-failed', {action}),
        },
    ).then((response) => {
        return response.data;
    });
};

export const chytApiAction: StrawberryApiType = (action, cluster, params, props) => {
    return strawberryApi(action, cluster, params, {...props, type: QueryEngine.CHYT});
};

export const spytApiAction: StrawberryApiType = (action, cluster, params, props) => {
    return strawberryApi(action, cluster, params, {...props, type: QueryEngine.SPYT});
};

export const dqApiAction: StrawberryApiType = (action, cluster, params, props) => {
    return strawberryApi(action, cluster, params, {...props, type: 'dq'});
};

const cliqueApis: Record<CliqueFamily, StrawberryApiType> = {
    chyt: chytApiAction,
    dq: dqApiAction,
};

export function getCliqueApi(family: CliqueFamily) {
    return cliqueApis[family];
}
