import {type ThunkAction} from 'redux-thunk';

import CancelHelper, {isCancelled} from '../../../utils/cancel-helper';
import {type ChytCliqueSpecletAction} from '../../reducers/cliques/speclet';
import {type RootState} from '../../reducers';
import {selectCluster} from '../../selectors/global';
import {selectIsAdmin} from '../../selectors/global/is-developer';
import {chytApiAction} from '../../../utils/strawberryControllerApi';
import {CHYT_SPECLET} from '../../../constants/clique-page';

type OptionsThunkAction = ThunkAction<Promise<void>, RootState, unknown, ChytCliqueSpecletAction>;

const cancelHelper = new CancelHelper();

export function chytLoadCliqueSpeclet(alias: string): OptionsThunkAction {
    return (dispatch, getState) => {
        const state = getState();
        const cluster = selectCluster(state);
        const isAdmin = selectIsAdmin(state);

        return chytApiAction(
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
                dispatch({type: CHYT_SPECLET.SUCCESS, data: {data: data.result, dataAlias: alias}});
            })
            .catch((error) => {
                if (!isCancelled(error)) {
                    dispatch({type: CHYT_SPECLET.FAILURE, data: {error}});
                }
            });
    };
}
