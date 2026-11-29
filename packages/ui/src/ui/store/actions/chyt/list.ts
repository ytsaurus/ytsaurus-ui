import {withTotalResources} from '../../../pages/chyt/helpers/resources';
import {selectCliqueColumnsSetting, selectCliqueFamily} from '../../selectors/chyt/family';
import {cliqueDispatch, createCliqueLoader, getCliqueApi} from './family';
import {type ThunkAction} from 'redux-thunk';

import {type RootState} from '../../reducers';
import {type ChytListAction} from '../../reducers/chyt/list';
import {CHYT_LIST} from '../../../constants/chyt-page';
import {isCancelled} from '../../../utils/cancel-helper';
import {selectCluster} from '../../../store/selectors/global';
import {selectIsAdmin} from '../../../store/selectors/global/is-developer';
import {selectChytListVisibleColumns} from '../../../store/selectors/chyt';

import {
    type CliqueFamily,
    type StrawberryApi,
    type StrawberryListAttributes,
} from '../../../utils/strawberryControllerApi';
import {type SettingsThunkAction, setSettingByKey} from '../settings';

import i18n from './i18n';

type ChytListThunkAction<T> = ThunkAction<Promise<T>, RootState, unknown, ChytListAction>;

const beginLoad = createCliqueLoader();

export function chytLoadList(cluster: string): ChytListThunkAction<void> {
    return (dispatch, getState) => {
        const family = selectCliqueFamily(getState());
        const api = getCliqueApi(family);
        const dispatchFamily = cliqueDispatch<ChytListAction>(dispatch, family);
        const state = getState();
        const isAdmin = selectIsAdmin(state);
        const request = beginLoad(getState);
        const columns = selectChytListVisibleColumns(state);

        dispatchFamily({type: CHYT_LIST.REQUEST});

        const extraColumns = -1 === columns.indexOf('pool') ? ['pool' as const] : [];

        const attributesSet = new Set<StrawberryListAttributes>([
            'yt_operation_id' as const,
            'creator' as const,
            'state' as const,
            'health' as const,
            'health_reason' as const,
            ...columns,
            ...extraColumns,
        ]);

        if (family === 'dq') {
            attributesSet.delete('total_cpu');
            attributesSet.delete('total_memory');
            attributesSet.add('instance_count');
            attributesSet.add('cpu_limit');
            attributesSet.add('memory_limit');
        }
        return api(
            'list',
            cluster,
            {attributes: [...attributesSet]},
            {isAdmin, cancelToken: request.cancelToken},
        )
            .then((data) => {
                if (!request.isCurrent()) {
                    return;
                }
                const items = data?.result?.map(({$value, $attributes = {}}) => {
                    return {
                        alias: $value,
                        ...withTotalResources($attributes),
                    };
                });

                dispatchFamily({type: CHYT_LIST.SUCCESS, data: {data: {items}}});
            })
            .catch((error) => {
                if (request.isCurrent() && !isCancelled(error)) {
                    dispatchFamily({type: CHYT_LIST.FAILURE, data: {error}});
                }
            });
    };
}

function refreshChytList(cluster: string, family: CliqueFamily): ChytListThunkAction<void> {
    return async (dispatch, getState) => {
        if (
            getState().global.paramsCluster === cluster &&
            selectCliqueFamily(getState()) === family
        ) {
            await dispatch(chytLoadList(cluster));
        }
    };
}

export function chytListAction<
    T extends StrawberryApi['action'],
    ApiItem extends StrawberryApi & {action: T} = StrawberryApi & {action: T},
>(
    cluster: string,
    action: T,
    params: ApiItem['params'],
    {skipLoadList, family: requestedFamily}: {skipLoadList?: boolean; family?: CliqueFamily} = {},
): ChytListThunkAction<ApiItem['response']> {
    return (dispatch, getState) => {
        const family = requestedFamily ?? selectCliqueFamily(getState());
        const api = getCliqueApi(family);
        const state = getState();
        const isAdmin = selectIsAdmin(state);

        return api(action, cluster, params, {isAdmin}).then((d) => {
            if (!skipLoadList) {
                dispatch(refreshChytList(cluster, family));
            }
            return d;
        });
    };
}

export function chytCliqueCreate(params: {
    cluster?: string;
    alias: string;
    instance_count: number;
    instance_cpu?: number;
    instance_total_memory?: number;
    pool: string;
    runAfterCreation: boolean;
}): ChytListThunkAction<void> {
    return (dispatch, getState) => {
        const family = selectCliqueFamily(getState());
        const api = getCliqueApi(family);
        const state = getState();
        const cluster = params.cluster ?? selectCluster(state);
        const isAdmin = selectIsAdmin(state);

        const {alias, runAfterCreation, pool, instance_count, instance_cpu, instance_total_memory} =
            params;
        return api(
            'create',
            cluster,
            {
                alias,
                speclet_options: {
                    active: runAfterCreation && Boolean(pool),
                    instance_count,
                    ...(instance_cpu !== undefined ? {instance_cpu} : undefined),
                    ...(instance_total_memory !== undefined ? {instance_total_memory} : undefined),
                    ...(pool ? {pool} : undefined),
                },
            },
            {isAdmin, successTitle: i18n('alert_clique-created', {alias})},
        ).finally(() => {
            dispatch(refreshChytList(cluster, family));
        });
    };
}

export function chytSetVisibleColumns(
    cluster: string,
    columns: Array<string>,
): SettingsThunkAction {
    return (dispatch, getState) => {
        const family = selectCliqueFamily(getState());
        return dispatch(setSettingByKey(selectCliqueColumnsSetting(getState()), columns)).then(
            () => {
                dispatch(refreshChytList(cluster, family));
            },
        );
    };
}
