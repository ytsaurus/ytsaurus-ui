import {type CliqueFamily, getCliqueApi} from '../../../utils/strawberryControllerApi';
import {selectCliqueFamily} from '../../selectors/cliques/family';
import {cliqueDispatch} from './family';
import {type ThunkAction} from 'redux-thunk';

import {CLIQUE_DETAILS} from '../../../constants/clique-page';
import {type RootState} from '../../reducers';
import {type CliqueAction} from '../../reducers/cliques/clique';
import {selectCluster} from '../../selectors/global';
import {selectIsAdmin} from '../../selectors/global/is-developer';
import CancelHelper, {isCancelled} from '../../../utils/cancel-helper';

type CliqueThunkAction<T = void> = ThunkAction<T, RootState, unknown, CliqueAction>;

const cancelHelper = new CancelHelper();

export function cliqueLoad(alias: string, routeCluster?: string): CliqueThunkAction {
    return (dispatch, getState) => {
        const family = selectCliqueFamily(getState());
        const api = getCliqueApi(family);
        const dispatchFamily = cliqueDispatch<CliqueAction>(dispatch, family);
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
                cancelToken: cancelHelper.removeAllAndGenerateNextToken(),
                skipErrorToast: true,
            },
        )
            .then((data) => {
                dispatchFamily({
                    type: CLIQUE_DETAILS.SUCCESS,
                    data: {data: data.result},
                });
            })
            .catch((error) => {
                if (!isCancelled(error)) {
                    dispatchFamily({type: CLIQUE_DETAILS.FAILURE, data: {error}});
                }
            });
    };
}

export function cliqueResetCurrentClique(cliqueFamily: CliqueFamily) {
    return {cliqueFamily, type: CLIQUE_DETAILS.PARTITION, data: {currentClique: ''}};
}
