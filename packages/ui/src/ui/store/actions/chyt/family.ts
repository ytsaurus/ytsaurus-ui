import {type Action, type Dispatch} from 'redux';

import {type RootState} from '../../reducers';
import {selectCluster} from '../../selectors/global';
import {selectCliqueFamily} from '../../selectors/chyt/family';
import {
    type CliqueFamily,
    chytApiAction,
    dqApiAction,
} from '../../../utils/strawberryControllerApi';
import CancelHelper from '../../../utils/cancel-helper';

export function cliqueDispatch<A extends Action>(dispatch: Dispatch<A>, family: CliqueFamily) {
    return (action: A) => dispatch(Object.assign({}, action, {cliqueFamily: family}));
}

export function getCliqueApi(family: CliqueFamily) {
    return family === 'dq' ? dqApiAction : chytApiAction;
}

// A loader owns cancellation and request identity; mutations do not cancel loads.
export function createCliqueLoader() {
    const cancelHelper = new CancelHelper();
    let requestId = 0;
    return (getState: () => RootState) => {
        const id = ++requestId;
        const state = getState();
        const family = selectCliqueFamily(state);
        const cluster = selectCluster(state);
        return {
            cancelToken: cancelHelper.removeAllAndGenerateNextToken(),
            isCurrent: () =>
                id === requestId &&
                selectCluster(getState()) === cluster &&
                selectCliqueFamily(getState()) === family,
        };
    };
}
