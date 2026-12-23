import {useCallback, useState} from 'react';
import {createSelector} from 'reselect';

import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {
    selectHasNextPage,
    selectHasQueriesListLoaded,
    selectIsFullTextSearchMode,
    selectIsQueriesListLoading,
    selectQueriesFilters,
    selectQueriesList,
    selectQueriesListError,
    selectQueriesListMode,
} from '../../../../store/selectors/query-tracker/queriesList';
import {QueriesListMode} from '../../../../types/query-tracker/queryList';
import {selectCluster} from '../../../../store/selectors/global';
import {SHARED_QUERY_ACO} from '../../../../store/selectors/query-tracker/query';
import {
    loadNextQueriesList,
    requestQueriesList,
} from '../../../../store/actions/query-tracker/queriesList';
import {useUpdater} from '../../../../hooks/use-updater';
import {QUERY_POLLING_INTERVAL} from '../../../../constants/queries';
import {type HistoryItem, prepareHistoryItems} from './adapters';
import {matchesHistoryFilters} from './matchesHistoryFilters';
import i18n from './i18n';

const MAX_PAGES_WITHOUT_MATCHES = 5;

const selectHistoryEntries = createSelector(
    [
        selectQueriesList,
        selectQueriesFilters,
        selectCluster,
        selectIsFullTextSearchMode,
        selectQueriesListMode,
    ],
    (queries, filters, cluster, fullTextSearch, listMode) => {
        // The sidebar reuses the same Redux list for tutorials.
        if (listMode !== QueriesListMode.History) {
            return [];
        }

        return prepareHistoryItems({
            queries: queries.filter((query) => matchesHistoryFilters(query, filters)),
            cluster,
            fullTextSearch,
            filter: filters.filter,
            noNameTitle: i18n('field_no-name'),
            sharedQueryAco: SHARED_QUERY_ACO,
        });
    },
);

const selectHistoryItems = createSelector([selectHistoryEntries], (entries) =>
    entries.filter((entry): entry is HistoryItem => 'id' in entry),
);

export function useHistoryItems() {
    return useSelector(selectHistoryItems);
}

export function useHistoryList() {
    const dispatch = useDispatch();
    const items = useSelector(selectHistoryEntries);
    const filters = useSelector(selectQueriesFilters);
    const {states, engines, executionModes} = filters;
    const loading = useSelector(selectIsQueriesListLoading);
    const hasLoaded = useSelector(selectHasQueriesListLoaded);
    const error = useSelector(selectQueriesListError);
    const morePages = useSelector(selectHasNextPage);
    const hasMore =
        morePages && states?.length !== 0 && engines?.length !== 0 && executionModes?.length !== 0;

    const update = useCallback(() => {
        dispatch(requestQueriesList(true));
    }, [dispatch]);
    useUpdater(update, {timeout: QUERY_POLLING_INTERVAL});

    // QueriesKit keeps loading while the end of the filtered list is visible.
    const [pagination, setPagination] = useState({filters, itemCount: 0, pages: 1});
    const initialPages = items.length ? 0 : 1;
    const pagesWithoutMatches =
        pagination.filters === filters && pagination.itemCount === items.length
            ? pagination.pages
            : initialPages;
    const isPaused = hasMore && pagesWithoutMatches >= MAX_PAGES_WITHOUT_MATCHES;

    return {
        items,
        loading: loading || (!hasLoaded && !error),
        error,
        onRetry: () => dispatch(requestQueriesList()),
        hasMore: hasMore && !isPaused,
        isPaused: isPaused && !loading && !error,
        onLoadMore: () => {
            if (!hasMore || loading || error) {
                return;
            }

            setPagination({
                filters,
                itemCount: items.length,
                pages: isPaused ? 1 : pagesWithoutMatches + 1,
            });
            dispatch(loadNextQueriesList());
        },
    };
}
