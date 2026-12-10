import {withTotalResources} from '../../../containers/cliques/helpers/resources';
import {getCliqueColumnsSetting} from '../../selectors/cliques/family';
import {cliqueDispatch} from './family';
import {type ThunkAction} from 'redux-thunk';

import {type RootState} from '../../reducers';
import {type CliqueListAction} from '../../reducers/cliques/list';
import {CLIQUE_LIST} from '../../../constants/clique-page';
import CancelHelper, {isCancelled} from '../../../utils/cancel-helper';
import {selectIsAdmin} from '../../selectors/global/is-developer';
import {selectCliqueListVisibleColumns} from '../../selectors/cliques';

import {
    type CliqueFamily,
    type StrawberryApi,
    type StrawberryListAttributes,
    getCliqueApi,
} from '../../../utils/strawberryControllerApi';
import {type SettingsThunkAction, setSettingByKey} from '../settings';

type CliqueListThunkAction<T> = ThunkAction<Promise<T>, RootState, unknown, CliqueListAction>;

const cancelHelpers: Record<CliqueFamily, CancelHelper> = {
    chyt: new CancelHelper(),
    dq: new CancelHelper(),
};

const listResourceAttributes: Record<
    CliqueFamily,
    Partial<Record<StrawberryListAttributes, StrawberryListAttributes[]>>
> = {
    chyt: {},
    dq: {
        total_cpu: ['instance_count', 'cpu_limit'],
        total_memory: ['instance_count', 'memory_limit'],
    },
};

export function cliqueLoadList(family: CliqueFamily, cluster: string): CliqueListThunkAction<void> {
    return (dispatch, getState) => {
        const cancelHelper = cancelHelpers[family];
        const api = getCliqueApi(family);
        const dispatchFamily = cliqueDispatch<CliqueListAction>(dispatch, family);
        const state = getState();
        const isAdmin = selectIsAdmin(state);
        const columns = selectCliqueListVisibleColumns(state, family);

        dispatchFamily({type: CLIQUE_LIST.REQUEST});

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

        const attributes = [...attributesSet].flatMap(
            (name) => listResourceAttributes[family][name] ?? [name],
        );

        return api(
            'list',
            cluster,
            {attributes: [...new Set(attributes)]},
            {isAdmin, cancelToken: cancelHelper.removeAllAndGenerateNextToken()},
        )
            .then((data) => {
                const items = data?.result?.map(({$value, $attributes = {}}) => {
                    return {alias: $value, ...withTotalResources($attributes)};
                });

                dispatchFamily({type: CLIQUE_LIST.SUCCESS, data: {data: {items}}});
            })
            .catch((error) => {
                if (!isCancelled(error)) {
                    dispatchFamily({type: CLIQUE_LIST.FAILURE, data: {error}});
                }
            });
    };
}

export function refreshCliqueList(
    cluster: string,
    family: CliqueFamily,
): CliqueListThunkAction<void> {
    return async (dispatch, getState) => {
        if (getState().global.paramsCluster === cluster) {
            await dispatch(cliqueLoadList(family, cluster));
        }
    };
}

export function cliqueListAction<
    T extends StrawberryApi['action'],
    ApiItem extends StrawberryApi & {action: T} = StrawberryApi & {action: T},
>(
    family: CliqueFamily,
    cluster: string,
    action: T,
    params: ApiItem['params'],
    {skipLoadList}: {skipLoadList?: boolean} = {},
): CliqueListThunkAction<ApiItem['response']> {
    return (dispatch, getState) => {
        const api = getCliqueApi(family);
        const state = getState();
        const isAdmin = selectIsAdmin(state);

        return api(action, cluster, params, {isAdmin}).then((d) => {
            if (!skipLoadList) {
                dispatch(refreshCliqueList(cluster, family));
            }
            return d;
        });
    };
}

export function cliqueSetVisibleColumns(
    family: CliqueFamily,
    cluster: string,
    columns: Array<string>,
): SettingsThunkAction {
    return (dispatch) => {
        return dispatch(setSettingByKey(getCliqueColumnsSetting(family), columns)).then(() => {
            dispatch(refreshCliqueList(cluster, family));
        });
    };
}
