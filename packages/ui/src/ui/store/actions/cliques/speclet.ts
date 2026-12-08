import {selectCliqueFamily} from '../../selectors/cliques/family';
import {cliqueDispatch, createCliqueLoader, getCliqueApi} from './family';
import {type ThunkAction} from 'redux-thunk';

import {isCancelled} from '../../../utils/cancel-helper';
import {type CliqueSpecletAction} from '../../reducers/cliques/speclet';
import {type RootState} from '../../reducers';
import {selectCluster} from '../../selectors/global';
import {selectIsAdmin} from '../../selectors/global/is-developer';

import {CLIQUE_SPECLET} from '../../../constants/clique-page';

type OptionsThunkAction = ThunkAction<Promise<void>, RootState, unknown, CliqueSpecletAction>;

const beginLoad = createCliqueLoader();

export function cliqueLoadCliqueSpeclet(alias: string): OptionsThunkAction {
    return (dispatch, getState) => {
        const family = selectCliqueFamily(getState());
        const api = getCliqueApi(family);
        const dispatchFamily = cliqueDispatch<CliqueSpecletAction>(dispatch, family);
        const state = getState();
        const cluster = selectCluster(state);
        const isAdmin = selectIsAdmin(state);

        const request = beginLoad(getState);
        return api(
            'get_speclet',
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
                    type: CLIQUE_SPECLET.SUCCESS,
                    data: {data: data.result, dataAlias: alias},
                });
            })
            .catch((error) => {
                if (request.isCurrent() && !isCancelled(error)) {
                    dispatchFamily({type: CLIQUE_SPECLET.FAILURE, data: {error}});
                }
            });
    };
}
