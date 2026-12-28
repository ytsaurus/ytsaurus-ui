import {type ThunkAction} from 'redux-thunk';

import {
    CONSUMER_STATUS_LOAD_FAILURE,
    CONSUMER_STATUS_LOAD_REQUEST,
    CONSUMER_STATUS_LOAD_SUCCESS,
} from '../../../../../constants/navigation/tabs/consumer';
import {YTApiId, ytApiV3Id} from '../../../../../rum/rum-wrap-api';
import {type RootState} from '../../../../../store/reducers';
import {type ConsumerStatusAction} from '../../../../../store/reducers/navigation/tabs/consumer/status';
import {selectPath, selectTransaction} from '../../../../../store/selectors/navigation';
import {selectCluster} from '../../../../../store/selectors/global';
import {prepareRequest} from '../../../../../utils/navigation';
import CancelHelper, {isCancelled} from '../../../../../utils/cancel-helper';

type ConsumerThunkAction = ThunkAction<void, RootState, unknown, ConsumerStatusAction>;

const requests = new CancelHelper();

export function loadConsumerStatus(): ConsumerThunkAction {
    return (dispatch, getState) => {
        const state = getState();
        const cluster = selectCluster(state);
        const path = selectPath(state);
        const transaction = selectTransaction(state);

        dispatch({type: CONSUMER_STATUS_LOAD_REQUEST, data: {cluster, path, transaction}});
        return ytApiV3Id
            .get(
                YTApiId.queueConsumerStatus,
                prepareRequest('/@queue_consumer_status', {path, transaction}),
                requests.removeAllAndSave,
            )
            .then((data) => {
                dispatch({
                    type: CONSUMER_STATUS_LOAD_SUCCESS,
                    data,
                });
            })
            .catch((error: Error) => {
                if (isCancelled(error)) {
                    return;
                }
                dispatch({
                    type: CONSUMER_STATUS_LOAD_FAILURE,
                    data: error,
                });
            });
    };
}

export function cancelConsumerStatus(): ConsumerThunkAction {
    return () => requests.removeAllRequests();
}
