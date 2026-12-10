import {type Action} from 'redux';

import {type ActionD, type YTError} from '../../../types';

import {CLIQUE_LIST} from '../../../constants/clique-page';
import {type StrawberryListResponseItem} from '../../../utils/strawberryControllerApi';

import {mergeStateOnClusterChange} from '../utils';

export type CliqueListState = {
    loading: boolean | undefined;
    loaded: boolean | undefined;
    error: YTError | undefined;

    data: {items?: Array<CliqueInfo>};
};

export type CliqueInfo = Omit<
    NonNullable<StrawberryListResponseItem['$attributes']>,
    'cpu_limit' | 'memory_limit'
> & {
    alias: string;
};

const initialState: CliqueListState = {
    loading: undefined,
    loaded: undefined,
    error: undefined,

    data: {},
};

function reducer(state = initialState, action: CliqueListAction) {
    switch (action.type) {
        case CLIQUE_LIST.REQUEST:
            return {...state, loading: true};
        case CLIQUE_LIST.SUCCESS:
            return {...state, ...action.data, loading: false, loaded: true};
        case CLIQUE_LIST.CANCELLED:
            return {...state, loading: false};
        case CLIQUE_LIST.FAILURE:
            return {...state, loading: false, ...action.data};
        default:
            return state;
    }
}

export type CliqueListAction =
    | Action<typeof CLIQUE_LIST.REQUEST>
    | ActionD<typeof CLIQUE_LIST.SUCCESS, Pick<CliqueListState, 'data'>>
    | Action<typeof CLIQUE_LIST.CANCELLED>
    | ActionD<typeof CLIQUE_LIST.FAILURE, Pick<CliqueListState, 'error'>>;

export default mergeStateOnClusterChange(initialState, {}, reducer);
