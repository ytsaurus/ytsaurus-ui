import {
    CONSUMER_STATUS_LOAD_FAILURE,
    CONSUMER_STATUS_LOAD_REQUEST,
    CONSUMER_STATUS_LOAD_SUCCESS,
} from '../../../../../constants/navigation/tabs/consumer';
import {mergeStateOnClusterChange} from '../../../../../store/reducers/utils';
import {type ActionD, type YTError} from '../../../../../types';
import {type NavigationRequestContext} from '../../../../../types/navigation/request-context';
import {type TPerformanceCounters} from '../queue/types';

export interface YtConsumerStatus {
    error?: YTError; // may be missing
    // All attributes below are missing if error is not null.
    target_queue: string;
    vital: boolean;
    owner: string; // Always username.
    partition_count: number;
    read_data_weight_rate: TPerformanceCounters; // (unimplemented)
    read_row_count_rate: TPerformanceCounters; // (unimplemented)
}

export interface ConsumerQueueInfo {
    queue: string;
    vital: boolean;
}

export interface ConsumerStatusData {
    error?: YTError;
    alerts?: Record<string, YTError>;
    queue_agent_host?: string;
    queues?: Record<string, YtConsumerStatus>;
    registrations?: Array<ConsumerQueueInfo>;
    queue_consumer_names?: string[];
    consumers?: Record<string, ConsumerStatusData>;
}

export interface ConsumerStatusState {
    context?: NavigationRequestContext;
    statusLoading: boolean;
    statusLoaded: boolean;
    statusError: YTError | null;
    consumerData: ConsumerStatusData | null;
}

export const initialState: ConsumerStatusState = {
    statusLoading: false,
    statusLoaded: false,
    statusError: null,
    consumerData: null,
};

function reducer(state = initialState, action: ConsumerStatusAction): ConsumerStatusState {
    switch (action.type) {
        case CONSUMER_STATUS_LOAD_REQUEST: {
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

        case CONSUMER_STATUS_LOAD_SUCCESS: {
            return {
                ...state,
                consumerData: action.data,
                statusLoading: false,
                statusLoaded: true,
                statusError: null,
            };
        }

        case CONSUMER_STATUS_LOAD_FAILURE: {
            return {...state, statusLoading: false, statusError: action.data};
        }

        default: {
            return state;
        }
    }
}

export type ConsumerStatusAction =
    | ActionD<typeof CONSUMER_STATUS_LOAD_REQUEST, NavigationRequestContext>
    | ActionD<typeof CONSUMER_STATUS_LOAD_SUCCESS, ConsumerStatusState['consumerData']>
    | ActionD<typeof CONSUMER_STATUS_LOAD_FAILURE, YTError>;

export default mergeStateOnClusterChange(initialState, {}, reducer);
