import {type ThunkAction} from 'redux-thunk';
import CancelHelper, {isCancelled} from '../../../utils/cancel-helper';
import {wrapApiPromiseByToaster} from '../../../utils/utils';
import {type RootState} from '../../reducers';
import {loadQueriesList} from './api';
import {
    selectHasQueriesListLoaded,
    selectQueriesFilters,
    selectQueriesList,
    selectQueriesListCursorParams,
    selectQueriesListFilterParams,
    selectQueriesListMode,
} from '../../selectors/query-tracker/queriesList';
import {
    DefaultQueriesListFilter,
    type QueriesListFilter,
    QueriesListMode,
} from '../../../types/query-tracker/queryList';
import {QueriesHistoryCursorDirection} from '../../reducers/query-tracker/query-tracker-contants';
import {
    setCursor,
    setFilter,
    setLoading,
    updateListState,
} from '../../reducers/query-tracker/queryListSlice';
import {type QueryItem} from '../../../types/query-tracker/api';
import {selectSettingsQueryTrackerNewQueriesView} from '../../selectors/settings/settings-queries';

type AsyncAction = ThunkAction<any, RootState, any, any>;

const QUERIES_LIST_LIMIT = 20;

const queriesListCancelHelper = new CancelHelper();
let queriesListRequestSeq = 0;

export const resetQueryList =
    (silent = false): AsyncAction =>
    (dispatch) => {
        dispatch(
            updateListState({
                items: [],
                hasLoaded: false,
                error: undefined,
                cursor: {
                    direction: QueriesHistoryCursorDirection.PAST,
                },
            }),
        );
        dispatch(requestQueriesList(silent));
    };

export function requestQueriesList(silent = false): AsyncAction {
    return async (dispatch, getState) => {
        const requestId = ++queriesListRequestSeq;
        const state = getState();
        const list = selectQueriesList(state);
        const showInlineError =
            selectSettingsQueryTrackerNewQueriesView(state) &&
            selectQueriesListMode(state) === QueriesListMode.History;

        if (!silent || !selectHasQueriesListLoaded(state)) {
            dispatch(setLoading(true));
        }

        try {
            const result = await wrapApiPromiseByToaster(
                dispatch(
                    loadQueriesList({
                        params: selectQueriesListFilterParams(state),
                        cursor: selectQueriesListCursorParams(state),
                        limit: QUERIES_LIST_LIMIT,
                        cancellation: queriesListCancelHelper.removeAllAndSave,
                    }),
                ),
                {
                    toasterName: 'load_history_list',
                    skipSuccessToast: true,
                    errorTitle: 'Failed to load query-tracker list',
                    skipErrorToast: showInlineError,
                },
            );

            if (requestId !== queriesListRequestSeq) {
                return;
            }

            const itemsMap = new Map<string, QueryItem>();
            list.forEach((item) => itemsMap.set(item.id, item));
            result.queries.forEach((item) => itemsMap.set(item.id, item));
            const items = Array.from(itemsMap.values());
            items.sort((a, b) => {
                const timeA = new Date(a.start_time).getTime();
                const timeB = new Date(b.start_time).getTime();
                return timeB - timeA;
            });
            dispatch(
                updateListState({
                    items,
                    hasLoaded: true,
                    error: undefined,
                    hasMore: result.incomplete,
                    timestamp: result.timestamp,
                }),
            );
        } catch (error) {
            if (!isCancelled(error)) {
                if (requestId === queriesListRequestSeq) {
                    dispatch(updateListState({error}));
                }
                if (!showInlineError) {
                    throw error;
                }
            }
        } finally {
            if (requestId === queriesListRequestSeq) {
                dispatch(setLoading(false));
            }
        }
    };
}

export function loadNextQueriesList(direction = QueriesHistoryCursorDirection.PAST): AsyncAction {
    return (dispatch, getState) => {
        const state = getState();
        const items = selectQueriesList(state);

        const isFuture = direction === QueriesHistoryCursorDirection.FUTURE;
        const lastItem = items[isFuture ? 0 : items.length - 1];

        if (items.length) {
            dispatch(
                setCursor({
                    cursorTime: lastItem.start_time,
                    direction,
                }),
            );
            dispatch(requestQueriesList());
        }
    };
}

export function resetFilter(): AsyncAction {
    return (dispatch, getState) => {
        const state = getState();
        const listMode = selectQueriesListMode(state);
        const currentFilter = selectQueriesFilters(state);

        dispatch(setFilter({...DefaultQueriesListFilter[listMode], filter: currentFilter.filter}));
        dispatch(requestQueriesList());
    };
}

export function applyFilter(patch: QueriesListFilter): AsyncAction {
    return (dispatch, getState) => {
        const filter = selectQueriesFilters(getState());

        dispatch(setFilter({...filter, ...patch}));
        const silent = !('filter' in patch);
        dispatch(resetQueryList(silent));
    };
}

export function applyListMode(listMode: QueriesListMode): AsyncAction {
    return (dispatch) => {
        dispatch(
            updateListState({
                listMode,
                filter: DefaultQueriesListFilter[listMode],
                cursor: {direction: QueriesHistoryCursorDirection.PAST},
                items: [],
                hasLoaded: false,
                error: undefined,
            }),
        );
        dispatch(resetQueryList());
    };
}

export function updateQueryInList(queryId: string, updates: Partial<QueryItem>): AsyncAction {
    return (dispatch, getState) => {
        const state = getState();
        const items = selectQueriesList(state);

        const updatedItems = items.map((item) =>
            item.id === queryId ? {...item, ...updates} : item,
        );

        dispatch(
            updateListState({
                items: updatedItems,
            }),
        );
    };
}
