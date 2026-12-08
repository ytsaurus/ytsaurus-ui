import {type ThunkAction} from 'redux-thunk';
import {type RootState} from '../../reducers';
import {type CliqueListAction} from '../../reducers/cliques/list';
import {selectCluster} from '../../selectors/global';
import {selectIsAdmin} from '../../selectors/global/is-developer';
import {chytApiAction} from '../../../utils/strawberryControllerApi';
import {refreshCliqueList} from '../cliques/list';
import i18n from '../cliques/i18n';

type CliqueListThunkAction<T> = ThunkAction<Promise<T>, RootState, unknown, CliqueListAction>;

export function chytCliqueCreate(params: {
    cluster?: string;
    alias: string;
    instance_count: number;
    instance_cpu?: number;
    instance_total_memory?: number;
    pool: string;
    runAfterCreation: boolean;
}): CliqueListThunkAction<void> {
    return (dispatch, getState) => {
        const family = 'chyt';
        const api = chytApiAction;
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
            dispatch(refreshCliqueList(cluster, family));
        });
    };
}
