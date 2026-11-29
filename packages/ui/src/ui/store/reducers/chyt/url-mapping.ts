import isEqual_ from 'lodash/isEqual';

import {initialState} from './list-filters';
import {type RootState} from '../../../store/reducers';
import {produce} from 'immer';
import {updateIfChanged} from '../../../utils/utils';
import {type LocationParameters} from '../../../store/location';
import {parseSortStateArray, serializeSortStateArray} from '../../../utils/url-mapping';

function listParams(family: 'chyt' | 'dq'): LocationParameters {
    return {
        name: {
            stateKey: `${family}.listFilters.name`,
            initialState: initialState.name,
        },
        creator: {
            stateKey: `${family}.listFilters.creator`,
            initialState: initialState.creator,
        },
        state: {
            stateKey: `${family}.listFilters.state`,
            initialState: initialState.state,
        },
        sort: {
            stateKey: `${family}.listFilters.sortState`,
            initialState: initialState.sortState,
            options: {
                parse: parseSortStateArray,
                serialize: serializeSortStateArray,
            },
        },
    };
}

export const chytListParams = listParams('chyt');
export const dqListParams = listParams('dq');

export function getGhytListPreparedState(
    state: RootState,
    {query}: {query: RootState},
    family: 'chyt' | 'dq' = 'chyt',
): RootState {
    const queryData = query[family].listFilters;
    return produce(state, (draftState) => {
        const draft = draftState[family].listFilters;

        updateIfChanged(draft, 'name', queryData.name);
        updateIfChanged(draft, 'creator', queryData.creator);
        updateIfChanged(draft, 'state', queryData.state);
        updateIfChanged(draft, 'sortState', queryData.sortState, isEqual_);
    });
}

export const getDqListPreparedState = (state: RootState, params: {query: RootState}) =>
    getGhytListPreparedState(state, params, 'dq');
