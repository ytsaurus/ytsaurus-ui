import {getCliqueColumnsSetting, selectCliqueState} from './family';
import {createSelector} from 'reselect';
import uniq_ from 'lodash/uniq';
import compact_ from 'lodash/compact';

import {concatByAnd} from '../../../common/hammer/predicate';

import {type RootState} from '../../reducers';
import {type CliqueInfo} from '../../reducers/cliques/list';
import {type SortState} from '../../../types';
import {multiSortBySortStateArray} from '../../../utils/sort-helpers';
import {
    type CliqueFamily,
    type StrawberryListAttributes,
} from '../../../utils/strawberryControllerApi';
import {selectSettingsData} from '../settings/settings-base';

import {defaultColumns} from '../../../constants/cliques';

export const selectCliqueListData = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).list.data;

export const selectCliqueListAvailableCreators = createSelector([selectCliqueListData], (data) => {
    const {items = []} = data;
    return uniq_(items.map((item) => item.creator!)).sort();
});

export const selectCliqueListAvailableHealths = createSelector([selectCliqueListData], (data) => {
    const {items = []} = data;
    return compact_(uniq_(items.map((item) => item.health)).sort());
});

export const selectCliqueListAvailableStates = createSelector([selectCliqueListData], (data) => {
    const {items = []} = data;
    return uniq_(items.map((item) => item.state!)).sort();
});

export const selectCliqueCurrentAlias = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).clique.currentClique;

export const selectCliqueListFilterAlias = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).listFilters.name;
export const selectCliqueListFilterHealth = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).listFilters.health;
export const selectCliqueListFilterCreator = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).listFilters.creator;
export const selectCliqueListFilterState = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).listFilters.state;

type CliqueListColumns = Exclude<
    StrawberryListAttributes,
    'yt_operation_id' | 'cpu_limit' | 'memory_limit'
>;
const CLIQUE_LIST_SELECTABLE_COLUMNS: Record<Exclude<CliqueListColumns, 'health_reason'>, true> = {
    instance_count: true,
    total_cpu: true,
    total_memory: true,
    creation_time: true,
    stage: true,
    yt_operation_start_time: true,
    yt_operation_finish_time: true,
    speclet_modification_time: true,
    strawberry_state_modification_time: true,
    pool: true,
    health: true,
    creator: true,
    state: true,
};

export type CliqueSelectableColumn = keyof typeof CLIQUE_LIST_SELECTABLE_COLUMNS;

type CliqueColumnItem = {checked: boolean; column: CliqueListColumns};

export const selectCliqueListColumnsFromSettings = (state: RootState, family: CliqueFamily) => {
    return selectSettingsData(state)[getCliqueColumnsSetting(family)] ?? defaultColumns;
};

export const selectCliqueListVisibleColumns = createSelector(
    [selectCliqueListColumnsFromSettings],
    (columns): Array<CliqueSelectableColumn> => {
        const userColumns = new Set(columns);
        return compact_(
            columns.map((k) => {
                return CLIQUE_LIST_SELECTABLE_COLUMNS[
                    k as keyof typeof CLIQUE_LIST_SELECTABLE_COLUMNS
                ] && userColumns.has(k)
                    ? (k as CliqueSelectableColumn)
                    : null;
            }),
        );
    },
);

export const selectCliqueListColumns = createSelector(
    [selectCliqueListVisibleColumns],
    (columns): Array<CliqueColumnItem> => {
        const userColumns = new Set(columns);
        const res = columns.map((column) => {
            return {checked: true, column};
        });

        Object.keys(CLIQUE_LIST_SELECTABLE_COLUMNS).forEach((k) => {
            const column = k as CliqueSelectableColumn;
            if (!userColumns.has(column)) {
                res.push({checked: false, column});
            }
        });

        return res;
    },
);

export const selectCliqueListTableSortState = (state: RootState, family: CliqueFamily) =>
    selectCliqueState(state, family).listFilters.sortState;

export const selectCliqueListTableSortStateByName = createSelector(
    [selectCliqueListTableSortState],
    (sortState) => {
        return sortState.reduce(
            (acc, item, index) => {
                if (item.column) {
                    acc[item.column] = {
                        ...item,
                        multisortIndex: sortState.length > 1 ? index + 1 : undefined,
                    };
                }
                return acc;
            },
            {} as Record<keyof CliqueInfo, SortState<keyof CliqueInfo> & {multisortIndex?: number}>,
        );
    },
);

const selectCliqueFilterPredicate = createSelector(
    [
        selectCliqueListFilterAlias,
        selectCliqueListFilterCreator,
        selectCliqueListFilterState,
        selectCliqueListFilterHealth,
    ],
    (alias, creator, state, health) => {
        const predicates = compact_([
            alias ? (item: CliqueInfo) => -1 !== item.alias.indexOf(alias) : undefined,
            creator !== undefined ? (item: CliqueInfo) => creator === item.creator : undefined,
            state ? (item: CliqueInfo) => state === item.state : undefined,
            health ? (item: CliqueInfo) => health === item.health : undefined,
        ]);

        return predicates.length ? concatByAnd(...predicates) : undefined;
    },
);

export const selectCliqueListTableItems = createSelector(
    [selectCliqueListData, selectCliqueListTableSortState, selectCliqueFilterPredicate],
    (data, sortState, predicate) => {
        const {items = []} = data;

        const filteredItems = !predicate ? items : items.filter(predicate);

        const sortedItems = multiSortBySortStateArray(filteredItems, sortState);

        return sortedItems;
    },
);
