import {selectCliqueColumnsSetting, selectCliqueState} from './family';
import {createSelector} from 'reselect';
import uniq_ from 'lodash/uniq';
import compact_ from 'lodash/compact';

import {concatByAnd} from '../../../common/hammer/predicate';

import {type RootState} from '../../../store/reducers';
import {type ChytInfo} from '../../../store/reducers/chyt/list';
import {type SortState} from '../../../types';
import {multiSortBySortStateArray} from '../../../utils/sort-helpers';
import {type StrawberryListAttributes} from '../../../utils/strawberryControllerApi';
import {selectSettingsData} from '../../../store/selectors/settings/settings-base';

import {defaultColumns} from '../../../constants/chyt';

export const selectChytListData = (state: RootState) => selectCliqueState(state).list.data;

export const selectChytListAvailableCreators = createSelector([selectChytListData], (data) => {
    const {items = []} = data;
    return uniq_(items.map((item) => item.creator!)).sort();
});

export const selectChytListAvailableHealths = createSelector([selectChytListData], (data) => {
    const {items = []} = data;
    return compact_(uniq_(items.map((item) => item.health)).sort());
});

export const selectChytListAvailableStates = createSelector([selectChytListData], (data) => {
    const {items = []} = data;
    return uniq_(items.map((item) => item.state!)).sort();
});

export const selectChytCurrentAlias = (state: RootState) =>
    selectCliqueState(state).clique.currentClique;

export const selectChytListFilterAlias = (state: RootState) =>
    selectCliqueState(state).listFilters.name;
export const selectChytListFilterHealth = (state: RootState) =>
    selectCliqueState(state).listFilters.health;
export const selectChytListFilterCreator = (state: RootState) =>
    selectCliqueState(state).listFilters.creator;
export const selectChytListFilterState = (state: RootState) =>
    selectCliqueState(state).listFilters.state;

type ChytListColumns = Exclude<
    StrawberryListAttributes,
    'yt_operation_id' | 'cpu_limit' | 'memory_limit'
>;
const CHYT_LIST_SELECTABLE_COLUMNS: Record<Exclude<ChytListColumns, 'health_reason'>, true> = {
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

export type ChytSelectableColumn = keyof typeof CHYT_LIST_SELECTABLE_COLUMNS;

type ChytColumnItem = {checked: boolean; column: ChytListColumns};

export const selectChytListColumnsFromSettings = (state: RootState) => {
    return selectSettingsData(state)[selectCliqueColumnsSetting(state)] ?? defaultColumns;
};

export const selectChytListVisibleColumns = createSelector(
    [selectChytListColumnsFromSettings],
    (columns): Array<ChytSelectableColumn> => {
        const userColumns = new Set(columns);
        return compact_(
            columns.map((k) => {
                return CHYT_LIST_SELECTABLE_COLUMNS[
                    k as keyof typeof CHYT_LIST_SELECTABLE_COLUMNS
                ] && userColumns.has(k)
                    ? (k as ChytSelectableColumn)
                    : null;
            }),
        );
    },
);

export const selectChytListColumns = createSelector(
    [selectChytListVisibleColumns],
    (columns): Array<ChytColumnItem> => {
        const userColumns = new Set(columns);
        const res = columns.map((column) => {
            return {checked: true, column};
        });

        Object.keys(CHYT_LIST_SELECTABLE_COLUMNS).forEach((k) => {
            const column = k as ChytSelectableColumn;
            if (!userColumns.has(column)) {
                res.push({checked: false, column});
            }
        });

        return res;
    },
);

export const selectChytListTableSortState = (state: RootState) =>
    selectCliqueState(state).listFilters.sortState;

export const selectChytListTableSortStateByName = createSelector(
    [selectChytListTableSortState],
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
            {} as Record<keyof ChytInfo, SortState<keyof ChytInfo> & {multisortIndex?: number}>,
        );
    },
);

const selectChytFilterPredicate = createSelector(
    [
        selectChytListFilterAlias,
        selectChytListFilterCreator,
        selectChytListFilterState,
        selectChytListFilterHealth,
    ],
    (alias, creator, state, health) => {
        const predicates = compact_([
            alias ? (item: ChytInfo) => -1 !== item.alias.indexOf(alias) : undefined,
            creator !== undefined ? (item: ChytInfo) => creator === item.creator : undefined,
            state ? (item: ChytInfo) => state === item.state : undefined,
            health ? (item: ChytInfo) => health === item.health : undefined,
        ]);

        return predicates.length ? concatByAnd(...predicates) : undefined;
    },
);

export const selectChytListTableItems = createSelector(
    [selectChytListData, selectChytListTableSortState, selectChytFilterPredicate],
    (data, sortState, predicate) => {
        const {items = []} = data;

        const filteredItems = !predicate ? items : items.filter(predicate);

        const sortedItems = multiSortBySortStateArray(filteredItems, sortState);

        return sortedItems;
    },
);
