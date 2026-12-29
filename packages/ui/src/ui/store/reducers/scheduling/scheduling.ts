import {type Action} from 'redux';

import {mergeStateOnClusterChange} from '../../../store/reducers/utils';
import {
    CHANGE_CONTENT_MODE,
    CHANGE_POOL,
    CHANGE_POOL_CHILDREN_FILTER,
    CHANGE_TABLE_TREE_STATE,
    CHANGE_TREE,
    POOL_TOGGLE_DELETE_VISIBILITY,
    ROOT_POOL_NAME,
    SCHEDULING_CREATE_POOL_CANCELLED,
    SCHEDULING_DATA_CANCELLED,
    SCHEDULING_DATA_FAILURE,
    SCHEDULING_DATA_PARTITION,
    SCHEDULING_DATA_REQUEST,
    SCHEDULING_DATA_SUCCESS,
    SCHEDULING_DELETE_POOL_FAILURE,
    SCHEDULING_DELETE_POOL_REQUEST,
    SCHEDULING_DELETE_POOL_SUCCESS,
    SCHEDULING_EDIT_POOL_CANCELLED,
    SCHEDULING_EDIT_POOL_FAILURE,
    SCHEDULING_EDIT_POOL_REQUEST,
    SCHEDULING_EDIT_POOL_SUCCESS,
    TOGGLE_EDIT_VISIBILITY,
} from '../../../constants/scheduling';
import {type ActionD, type SortState, type YTError} from '../../../types';
import {type SchedulingContentMode} from '../../../store/selectors/scheduling/scheduling';
import {type PoolTreeNode} from '../../../utils/scheduling/pool-child';

export interface SchedulingEphemeralState {
    loading: boolean;
    loaded: boolean;
    error: boolean;
    errorData?: YTError;

    poolLoading: boolean;
    poolErrorData?: YTError;

    schedulerAlerts: Array<YTError>;
    treeResources: TreeResources;
    trees: Array<string>;

    editVisibility: boolean;
    editItem?: PoolTreeNode;

    deleteVisibility: boolean;
    deleteItem?: PoolTreeNode;

    attributesToFilter: undefined | Record<string, {parent?: string; abc: {id: number}}>;
    attributesToFilterParams: {lastTime: number; lastTree: string};
}

export interface TreeResources {
    resource_usage?: Record<string, number>;
    resource_limits?: Record<string, number>;
    resource_distribution_info?: {
        undistributed_resources?: Record<string, number>;
        distributed_burst_guarantee_resources?: Record<string, number>;
        undistributed_burst_guarantee_resources?: Record<string, number>;
        distributed_resource_flow?: Record<string, number>;
        undistributed_resource_flow?: Record<string, number>;
    };
    config?: {
        main_resource?: 'cpu' | 'gpu' | 'user_slots' | 'memory';
    };
}

export interface SchedulingPersistentState {
    treeState: 'collapsed' | 'expanded';
    poolChildrenFilter: '';
    contentMode: SchedulingContentMode;

    sortState: Array<SortState>;

    tree: string;
    pool: string;
    abcServiceFilter: {
        slug?: string;
        id?: number;
    };
    monitorChartStatus: {};
    operationRefId?: string;

    showAbsResources: boolean;
}

const ephemeralState: SchedulingEphemeralState = {
    loading: false,
    loaded: false,
    error: false,
    errorData: undefined,

    poolLoading: false,

    schedulerAlerts: [],
    treeResources: {},
    trees: [],

    editVisibility: false,
    editItem: undefined,

    deleteVisibility: false,
    deleteItem: undefined,

    attributesToFilter: undefined,
    attributesToFilterParams: {lastTime: 0, lastTree: ''},
};

const persistedState: SchedulingPersistentState = {
    treeState: 'collapsed',
    poolChildrenFilter: '',
    contentMode: 'summary',
    tree: '',
    pool: ROOT_POOL_NAME,
    abcServiceFilter: {
        slug: undefined,
    },
    monitorChartStatus: {},
    sortState: [{column: 'name', order: 'asc'}],
    showAbsResources: true,
};

export const initialState = {
    ...ephemeralState,
    ...persistedState,
};

export type SchedulingState = typeof initialState;

const reducer = (state = initialState, action: SchedulingAction) => {
    switch (action.type) {
        case SCHEDULING_DATA_REQUEST:
            return {
                ...state,
                loading: true,
                error: false,
                errorData: undefined,
            };

        case SCHEDULING_DATA_PARTITION:
            return {...state, ...action.data};

        case SCHEDULING_DATA_SUCCESS:
            return {
                ...state,
                ...action.data,
                loaded: true,
                loading: false,
            };

        case SCHEDULING_DATA_FAILURE:
            return {
                ...state,
                loading: false,
                error: true,
                errorData: action.data.error,
            };

        case SCHEDULING_DATA_CANCELLED:
            return {...state, ...ephemeralState};

        case SCHEDULING_DELETE_POOL_REQUEST:
        case SCHEDULING_EDIT_POOL_REQUEST:
            return {...state, poolLoading: true};

        case SCHEDULING_DELETE_POOL_SUCCESS:
        case SCHEDULING_EDIT_POOL_SUCCESS:
            return {
                ...state,
                poolLoading: false,
                poolErrorData: undefined,
            };

        case SCHEDULING_DELETE_POOL_FAILURE:
        case SCHEDULING_EDIT_POOL_FAILURE:
            return {
                ...state,
                poolLoading: false,
                poolErrorData: action.data.error,
            };

        case SCHEDULING_CREATE_POOL_CANCELLED:
        case SCHEDULING_EDIT_POOL_CANCELLED:
            return {
                ...state,
                poolLoading: false,
                poolErrorData: undefined,
            };

        case CHANGE_TREE:
            return {
                ...state,
                tree: action.data.tree,
                error: false,
                errorData: undefined,
            };

        case CHANGE_TABLE_TREE_STATE:
            return {...state, treeState: action.data.treeState};

        case CHANGE_POOL:
            return {
                ...state,
                pool: action.data.pool,
                poolErrorData: undefined,
                error: false,
                errorData: undefined,
            };

        case CHANGE_CONTENT_MODE:
            return {...state, contentMode: action.data.contentMode};

        case CHANGE_POOL_CHILDREN_FILTER:
            return {
                ...state,
                poolChildrenFilter: action.data.poolChildrenFilter,
            };

        case TOGGLE_EDIT_VISIBILITY: {
            const {visibility, item} = action.data;

            return {...state, editVisibility: visibility, editItem: item};
        }

        case POOL_TOGGLE_DELETE_VISIBILITY: {
            const {visibility, item} = action.data;

            return {...state, deleteVisibility: visibility, deleteItem: item};
        }

        default:
            return state;
    }
};

export type SchedulingAction =
    | Action<typeof SCHEDULING_DATA_REQUEST>
    | ActionD<typeof SCHEDULING_DATA_PARTITION, Partial<SchedulingState>>
    | ActionD<typeof SCHEDULING_DATA_SUCCESS, Pick<SchedulingState, 'treeResources'>>
    | ActionD<typeof SCHEDULING_DATA_FAILURE, {error: YTError}>
    | Action<typeof SCHEDULING_DATA_CANCELLED>
    | Action<typeof SCHEDULING_DELETE_POOL_REQUEST | typeof SCHEDULING_EDIT_POOL_REQUEST>
    | Action<typeof SCHEDULING_DELETE_POOL_SUCCESS | typeof SCHEDULING_EDIT_POOL_SUCCESS>
    | ActionD<
          typeof SCHEDULING_DELETE_POOL_FAILURE | typeof SCHEDULING_EDIT_POOL_FAILURE,
          {error: YTError}
      >
    | Action<typeof SCHEDULING_CREATE_POOL_CANCELLED | typeof SCHEDULING_EDIT_POOL_CANCELLED>
    | ActionD<typeof CHANGE_TREE, Pick<SchedulingState, 'tree'>>
    | ActionD<typeof CHANGE_TABLE_TREE_STATE, Pick<SchedulingState, 'treeState'>>
    | ActionD<typeof CHANGE_POOL, Pick<SchedulingState, 'pool'>>
    | ActionD<typeof CHANGE_CONTENT_MODE, Pick<SchedulingState, 'contentMode'>>
    | ActionD<typeof CHANGE_POOL_CHILDREN_FILTER, Pick<SchedulingState, 'poolChildrenFilter'>>
    | ActionD<
          typeof TOGGLE_EDIT_VISIBILITY,
          {item: SchedulingState['editItem']; visibility: boolean}
      >
    | ActionD<
          typeof POOL_TOGGLE_DELETE_VISIBILITY,
          {item: SchedulingState['deleteItem']; visibility: boolean}
      >;

export default mergeStateOnClusterChange(ephemeralState, persistedState, reducer);
