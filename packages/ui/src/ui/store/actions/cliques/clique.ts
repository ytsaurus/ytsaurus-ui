import {withTotalResources} from '../../../pages/cliques/helpers/resources';
import {type CliqueFamily} from '../../../utils/strawberryControllerApi';
import {selectCliqueFamily} from '../../selectors/cliques/family';
import {cliqueDispatch, createCliqueLoader, getCliqueApi} from './family';
import {type ThunkAction} from 'redux-thunk';

import {CLIQUE_DETAILS} from '../../../constants/clique-page';
import {type RootState} from '../../reducers';
import {type CliqueAction} from '../../reducers/cliques/clique';
import {selectCluster} from '../../selectors/global';
import {selectIsAdmin} from '../../selectors/global/is-developer';
import {isCancelled} from '../../../utils/cancel-helper';

type CliqueThunkAction<T = void> = ThunkAction<T, RootState, unknown, CliqueAction>;

const beginLoad = createCliqueLoader();

export function cliqueLoad(alias: string, routeCluster?: string): CliqueThunkAction {
    return (dispatch, getState) => {
        const family = selectCliqueFamily(getState());
        const api = getCliqueApi(family);
        const dispatchFamily = cliqueDispatch<CliqueAction>(dispatch, family);
        const request = beginLoad(getState);
        dispatchFamily({type: CLIQUE_DETAILS.REQUEST, data: {currentClique: alias}});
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
                    type: CLIQUE_DETAILS.SUCCESS,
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
                    dispatchFamily({type: CLIQUE_DETAILS.FAILURE, data: {error}});
                }
            });
    };
}

export function cliqueResetCurrentClique(cliqueFamily: CliqueFamily) {
    return {cliqueFamily, type: CLIQUE_DETAILS.PARTITION, data: {currentClique: ''}};
}
