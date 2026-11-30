import {CLIQUE_LIST_FILTERS} from '../../../constants/clique-page';
import {type ActionD, type SortState} from '../../../types';
import {replaceEmpty} from '../../../utils/empty';
import {type CliqueInfo} from './list';

export type CliqueListFilters = {
    name: string;
    creator: string | undefined;
    state: string | undefined;
    health: string | undefined;

    sortState: Array<SortState<keyof CliqueInfo>>;
};

export const initialState: CliqueListFilters = {
    name: '',
    creator: undefined,
    state: undefined,
    health: undefined,

    sortState: [{column: 'alias', order: 'asc'}],
};

export default function reducer(state = initialState, action: CliqueListFiltersAction) {
    switch (action.type) {
        case CLIQUE_LIST_FILTERS:
            return {...state, ...replaceEmpty(action.data)};
        default:
            return state;
    }
}

export type CliqueListFiltersAction = ActionD<
    typeof CLIQUE_LIST_FILTERS,
    Partial<CliqueListFilters>
>;
