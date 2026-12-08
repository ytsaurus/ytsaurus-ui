import {cliqueConfigs} from '../../../config/cliques';
import {withTotalResources} from '../../../pages/cliques/helpers/resources';
import {selectCliqueColumnsSetting, selectCliqueFamily} from '../../selectors/cliques/family';
import {cliqueDispatch, createCliqueLoader, getCliqueApi} from './family';
import {type ThunkAction} from 'redux-thunk';

import {type RootState} from '../../reducers';
import {type CliqueListAction} from '../../reducers/cliques/list';
import {CLIQUE_LIST} from '../../../constants/clique-page';
import {isCancelled} from '../../../utils/cancel-helper';
import {selectIsAdmin} from '../../selectors/global/is-developer';
import {selectCliqueListVisibleColumns} from '../../selectors/cliques';

import {
    type CliqueFamily,
    type StrawberryApi,
    type StrawberryListAttributes,
} from '../../../utils/strawberryControllerApi';
import {type SettingsThunkAction, setSettingByKey} from '../settings';

type CliqueListThunkAction<T> = ThunkAction<Promise<T>, RootState, unknown, CliqueListAction>;

const beginLoad = createCliqueLoader();

export function cliqueLoadList(cluster: string): CliqueListThunkAction<void> {
    return (dispatch, getState) => {
        const family = selectCliqueFamily(getState());
        const api = getCliqueApi(family);
        const dispatchFamily = cliqueDispatch<CliqueListAction>(dispatch, family);
        const state = getState();
        const isAdmin = selectIsAdmin(state);
        const request = beginLoad(getState);
        const columns = selectCliqueListVisibleColumns(state);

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

        const {listResourceAttributes} = cliqueConfigs[family];
        const attributes = [...attributesSet].flatMap(
            (attribute) => listResourceAttributes[attribute] ?? [attribute],
        );
        return api(
            'list',
            cluster,
            {attributes: [...new Set(attributes)]},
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

                dispatchFamily({type: CLIQUE_LIST.SUCCESS, data: {data: {items}}});
            })
            .catch((error) => {
                if (request.isCurrent() && !isCancelled(error)) {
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
        if (
            getState().global.paramsCluster === cluster &&
            selectCliqueFamily(getState()) === family
        ) {
            await dispatch(cliqueLoadList(cluster));
        }
    };
}

export function cliqueListAction<
    T extends StrawberryApi['action'],
    ApiItem extends StrawberryApi & {action: T} = StrawberryApi & {action: T},
>(
    cluster: string,
    action: T,
    params: ApiItem['params'],
    {skipLoadList, family: requestedFamily}: {skipLoadList?: boolean; family?: CliqueFamily} = {},
): CliqueListThunkAction<ApiItem['response']> {
    return (dispatch, getState) => {
        const family = requestedFamily ?? selectCliqueFamily(getState());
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
    cluster: string,
    columns: Array<string>,
): SettingsThunkAction {
    return (dispatch, getState) => {
        const family = selectCliqueFamily(getState());
        return dispatch(setSettingByKey(selectCliqueColumnsSetting(getState()), columns)).then(
            () => {
                dispatch(refreshCliqueList(cluster, family));
            },
        );
    };
}
