import {withTotalResources} from '../../../pages/chyt/helpers/resources';
import {type CliqueFamily} from '../../../utils/strawberryControllerApi';
import {selectCliqueFamily} from '../../selectors/chyt/family';
import {cliqueDispatch, createCliqueLoader, getCliqueApi} from './family';
import {type ThunkAction} from 'redux-thunk';

import {CHYT_CLIQUE} from '../../../constants/chyt-page';
import {type RootState} from '../../../store/reducers';
import {type ChytCliqueAction} from '../../../store/reducers/chyt/clique';
import {selectCluster} from '../../../store/selectors/global';
import {selectIsAdmin} from '../../../store/selectors/global/is-developer';
import {isCancelled} from '../../../utils/cancel-helper';

type ChytCliqueThunkAction<T = void> = ThunkAction<T, RootState, unknown, ChytCliqueAction>;

const beginLoad = createCliqueLoader();

export function chytCliqueLoad(alias: string, routeCluster?: string): ChytCliqueThunkAction {
    return (dispatch, getState) => {
        const family = selectCliqueFamily(getState());
        const api = getCliqueApi(family);
        const dispatchFamily = cliqueDispatch<ChytCliqueAction>(dispatch, family);
        const request = beginLoad(getState);
        dispatchFamily({type: CHYT_CLIQUE.REQUEST, data: {currentClique: alias}});
        const state = getState();
        const cluster = routeCluster ?? selectCluster(state);
        const isAdmin = selectIsAdmin(state);
        return api(
            'get_brief_info',
            cluster,
            {alias},
            {
                isAdmin,
                cancelToken: request.cancelToken,
                skipErrorToast: true,
            },
        )
            .then((data) => {
                if (!request.isCurrent()) {
                    return;
                }
                dispatchFamily({
                    type: CHYT_CLIQUE.SUCCESS,
                    data: {
                        data: {
                            ...data.result,
                            ctl_attributes: withTotalResources(data.result.ctl_attributes ?? {}),
                        },
                    },
                });
            })
            .catch((error) => {
                if (request.isCurrent() && !isCancelled(error)) {
                    dispatchFamily({type: CHYT_CLIQUE.FAILURE, data: {error}});
                }
            });
    };
}

export function chytResetCurrentClique(cliqueFamily: CliqueFamily = 'chyt') {
    return {cliqueFamily, type: CHYT_CLIQUE.PARTITION, data: {currentClique: ''}};
}
