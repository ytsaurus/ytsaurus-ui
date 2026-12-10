import {type CliqueFamily} from '../../../utils/strawberryControllerApi';
import {cliqueDispatch} from './family';

import {type ThunkAction} from 'redux-thunk';

import {CLIQUE_LIST_FILTERS} from '../../../constants/clique-page';
import {type RootState} from '../../reducers';
import {type CliqueInfo} from '../../reducers/cliques/list';
import {
    type CliqueListFilters,
    type CliqueListFiltersAction,
} from '../../reducers/cliques/list-filters';
import {selectCliqueListTableSortState} from '../../selectors/cliques';
import {type OrderType, updateSortStateArray} from '../../../utils/sort-helpers';

type CliqueFiltersThunkAction<T = unknown> = ThunkAction<
    T,
    RootState,
    unknown,
    CliqueListFiltersAction
>;

export function cliqueUpdateListFilters(
    family: CliqueFamily,
    data: Partial<CliqueListFilters>,
): CliqueFiltersThunkAction {
    return (dispatch) =>
        cliqueDispatch<CliqueListFiltersAction>(
            dispatch,
            family,
        )({type: CLIQUE_LIST_FILTERS, data});
}

export function cliqueToggleSortState(
    family: CliqueFamily,
    column: keyof CliqueInfo,
    order: OrderType,
    options: {multisort?: boolean},
): CliqueFiltersThunkAction {
    return (dispatch, getState) => {
        const prevSortState = selectCliqueListTableSortState(getState(), family);
        const sortState = updateSortStateArray(prevSortState, {column, order}, options);

        dispatch(cliqueUpdateListFilters(family, {sortState}));
    };
}
