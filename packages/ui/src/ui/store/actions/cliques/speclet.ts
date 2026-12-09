import {getCliqueApi} from '../../../utils/strawberryControllerApi';
import {selectCliqueFamily} from '../../selectors/cliques/family';
import {cliqueDispatch} from './family';
import {type ThunkAction} from 'redux-thunk';

import CancelHelper, {isCancelled} from '../../../utils/cancel-helper';
import {type CliqueSpecletAction} from '../../reducers/cliques/speclet';
import {type RootState} from '../../reducers';
import {selectCluster} from '../../selectors/global';
import {selectIsAdmin} from '../../selectors/global/is-developer';

import {CLIQUE_SPECLET} from '../../../constants/clique-page';

type OptionsThunkAction = ThunkAction<Promise<void>, RootState, unknown, CliqueSpecletAction>;

const cancelHelper = new CancelHelper();

export function cliqueLoadCliqueSpeclet(alias: string): OptionsThunkAction {
    return (dispatch, getState) => {
        const family = selectCliqueFamily(getState());
        const api = getCliqueApi(family);
        const dispatchFamily = cliqueDispatch<CliqueSpecletAction>(dispatch, family);
        const state = getState();
        const cluster = selectCluster(state);
        const isAdmin = selectIsAdmin(state);

        return api(
            'get_speclet',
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
                    type: CLIQUE_SPECLET.SUCCESS,
                    data: {data: data.result, dataAlias: alias},
                });
            })
            .catch((error) => {
                if (!isCancelled(error)) {
                    dispatchFamily({type: CLIQUE_SPECLET.FAILURE, data: {error}});
                }
            });
    };
}
