import {type Action} from 'redux';
import {type ActionD, type YTError} from '../../../types';
import {mergeStateOnClusterChange} from '../utils';
import {
    SCHEDULING_EXPANDED_POOLS_CANCELLED,
    SCHEDULING_EXPANDED_POOLS_FAILURE,
    SCHEDULING_EXPANDED_POOLS_PARTITION,
    SCHEDULING_EXPANDED_POOLS_REQUEST,
    SCHEDULING_EXPANDED_POOLS_SUCCESS,
} from '../../../constants/scheduling';
import {EMPTY_OBJECT} from '../../../constants/empty';
import {
    type OperationInfo,
    type PoolInfo,
} from '../../../store/selectors/scheduling/scheduling-pools';
import {type CypressNode, type CypressNodeRaw} from '../../../../shared/yt-types';

type PoolCypressAttributes = {
    weight?: number;
    max_operation_count?: number;
    max_running_operation_count?: number;
    resource_limits?: Record<string, number>;
    strong_guarantee_resources?: Record<string, number>;
    integral_guarantees?: {
        guarantee_type?: string;
        burst_guarantee_resources?: Record<string, number>;
        resource_flow?: Record<string, number>;
    };
    fifo_sort_parameters?: string[];
    forbid_immediate_operations?: boolean;
    create_ephemeral_subpools?: boolean;
    abc_object_type?: string;
    ephemeral_subpool_config?: unknown;
};

export type PoolCypressData = CypressNode<PoolCypressAttributes, string>;

export interface PoolCypressTree {
    [name: string]: PoolCypressTreeOutput;
}

export type PoolCypressTreeOutput = CypressNodeRaw<PoolCypressAttributes, PoolCypressTree | null>;

export type ExpandedPoolInfo = {parentPoolPath: string; isEphemeral?: boolean};

export interface ExpandedPoolsState {
    loading: boolean;
    loaded: boolean;
    error?: YTError;

    rawPools: Record<string, PoolInfo>;
    rawOperations: Record<string, OperationInfo>;
    flattenCypressData: Record<string, PoolCypressData | PoolCypressTreeOutput>;
    expandedPoolsTree: string;

    /**
     * expandedPools: Record<tree_name, Map<pool_name, ExpandedPoolInfo>>
     * example: `{'childPoolName': {parentPoolPath: 'parentPoolName/subParentName', isEphemeral: true}}`
     */
    expandedPools: Record<string, Map<string, ExpandedPoolInfo> | undefined>;
    loadAll: boolean;
}

const persistentState: Pick<ExpandedPoolsState, 'loadAll'> = {
    loadAll: false,
};

const ephemeralState: Omit<ExpandedPoolsState, keyof typeof persistentState> = {
    loading: false,
    loaded: false,
    error: undefined,

    rawPools: EMPTY_OBJECT,
    rawOperations: EMPTY_OBJECT,
    flattenCypressData: EMPTY_OBJECT,

    expandedPoolsTree: '',

    expandedPools: EMPTY_OBJECT, //
};

const initialState = {...persistentState, ...ephemeralState};

function reducer(state = initialState, action: ExpandedPoolsAction): ExpandedPoolsState {
    switch (action.type) {
        case SCHEDULING_EXPANDED_POOLS_REQUEST:
            return {...state, loading: true};
        case SCHEDULING_EXPANDED_POOLS_FAILURE:
            return {...state, ...action.data, loading: false, loaded: false};
        case SCHEDULING_EXPANDED_POOLS_CANCELLED:
            return {...state, loading: false};
        case SCHEDULING_EXPANDED_POOLS_SUCCESS:
            return {
                ...state,
                ...action.data,
                loading: false,
                loaded: true,
                error: undefined,
            };
        case SCHEDULING_EXPANDED_POOLS_PARTITION:
            return {...state, ...action.data};
    }
    return state;
}

export type ExpandedPoolsAction =
    | Action<typeof SCHEDULING_EXPANDED_POOLS_REQUEST>
    | Action<typeof SCHEDULING_EXPANDED_POOLS_CANCELLED>
    | ActionD<typeof SCHEDULING_EXPANDED_POOLS_FAILURE, Pick<ExpandedPoolsState, 'error'>>
    | ActionD<
          typeof SCHEDULING_EXPANDED_POOLS_SUCCESS,
          Pick<
              ExpandedPoolsState,
              'rawOperations' | 'rawPools' | 'expandedPoolsTree' | 'flattenCypressData'
          >
      >
    | ActionD<
          typeof SCHEDULING_EXPANDED_POOLS_PARTITION,
          Partial<Pick<ExpandedPoolsState, 'expandedPools' | 'loadAll'>>
      >;

export default mergeStateOnClusterChange(ephemeralState, persistentState, reducer);
