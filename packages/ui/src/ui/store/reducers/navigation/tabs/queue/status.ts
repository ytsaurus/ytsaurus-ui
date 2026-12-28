import {
    QUEUE_STATUS_LOAD_FAILURE,
    QUEUE_STATUS_LOAD_REQUEST,
    QUEUE_STATUS_LOAD_SUCCESS,
} from '../../../../../constants/navigation/tabs/queue';
import {mergeStateOnClusterChange} from '../../../../../store/reducers/utils';
import {type ActionD, type YTError} from '../../../../../types';
import {type NavigationRequestContext} from '../../../../../types/navigation/request-context';
import {type YtQueueStatus} from './types';

export interface QueueStatusState {
    context?: NavigationRequestContext;
    statusLoading: boolean;
    statusLoaded: boolean;
    statusError: YTError | null;
    statusData: YtQueueStatus | null;
}

export const initialState: QueueStatusState = {
    statusLoading: false,
    statusLoaded: false,
    statusError: null,
    statusData: null,
};

function reducer(state = initialState, action: QueueStatusAction): QueueStatusState {
    switch (action.type) {
        case QUEUE_STATUS_LOAD_REQUEST: {
            const context = action.data;
            const sameContext =
                state.context?.cluster === context.cluster &&
                state.context?.path === context.path &&
                state.context?.transaction === context.transaction;
            return {
                ...(sameContext ? state : initialState),
                context,
                statusLoading: true,
            };
        }

        case QUEUE_STATUS_LOAD_SUCCESS: {
            return {
                ...state,
                statusData: action.data,
                statusLoading: false,
                statusLoaded: true,
                statusError: null,
            };
        }

        case QUEUE_STATUS_LOAD_FAILURE: {
            return {...state, statusLoading: false, statusError: action.data};
        }

        default: {
            return state;
        }
    }
}

export type QueueStatusAction =
    | ActionD<typeof QUEUE_STATUS_LOAD_REQUEST, NavigationRequestContext>
    | ActionD<typeof QUEUE_STATUS_LOAD_SUCCESS, YtQueueStatus>
    | ActionD<typeof QUEUE_STATUS_LOAD_FAILURE, YTError>;

export default mergeStateOnClusterChange(initialState, {}, reducer);
