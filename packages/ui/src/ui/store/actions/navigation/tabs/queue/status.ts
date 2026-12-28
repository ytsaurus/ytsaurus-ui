import {type ThunkAction} from 'redux-thunk';

import {
    QUEUE_STATUS_LOAD_FAILURE,
    QUEUE_STATUS_LOAD_REQUEST,
    QUEUE_STATUS_LOAD_SUCCESS,
} from '../../../../../constants/navigation/tabs/queue';
import {YTApiId, ytApiV3Id} from '../../../../../rum/rum-wrap-api';
import {type RootState} from '../../../../../store/reducers';
import {type QueueStatusAction} from '../../../../../store/reducers/navigation/tabs/queue/status';
import {type YtQueueStatus} from '../../../../../store/reducers/navigation/tabs/queue/types';
import {selectPath, selectTransaction} from '../../../../../store/selectors/navigation';
import {selectCluster} from '../../../../../store/selectors/global';
import {prepareRequest} from '../../../../../utils/navigation';
import CancelHelper, {isCancelled} from '../../../../../utils/cancel-helper';

type QueueThunkAction = ThunkAction<void, RootState, unknown, QueueStatusAction>;

const requests = new CancelHelper();

export function loadQueueStatus(): QueueThunkAction {
    return (dispatch, getState) => {
        const state = getState();
        const cluster = selectCluster(state);
        const path = selectPath(state);
        const transaction = selectTransaction(state);

        dispatch({type: QUEUE_STATUS_LOAD_REQUEST, data: {cluster, path, transaction}});
        return ytApiV3Id
            .get(
                YTApiId.queueStatus,
                prepareRequest('/@queue_status', {path, transaction}),
                requests.removeAllAndSave,
            )
            .then((data: YtQueueStatus) => {
                dispatch({
                    type: QUEUE_STATUS_LOAD_SUCCESS,
                    data,
                });
            })
            .catch((error: Error) => {
                if (isCancelled(error)) {
                    return;
                }
                dispatch({
                    type: QUEUE_STATUS_LOAD_FAILURE,
                    data: error,
                });
            });
    };
}

export function cancelQueueStatus(): QueueThunkAction {
    return () => requests.removeAllRequests();
}
