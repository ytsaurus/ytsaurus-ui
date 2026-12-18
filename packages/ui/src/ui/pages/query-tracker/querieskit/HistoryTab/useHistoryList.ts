import {useCallback, useMemo, useState} from 'react';

import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {
    selectHasNextPage,
    selectHasQueriesListLoaded,
    selectIsFullTextSearchMode,
    selectIsQueriesListLoading,
    selectQueriesFilters,
    selectQueriesList,
    selectQueriesListError,
} from '../../../../store/selectors/query-tracker/queriesList';
import {selectCluster} from '../../../../store/selectors/global';
import {SHARED_QUERY_ACO} from '../../../../store/selectors/query-tracker/query';
import {
    loadNextQueriesList,
    requestQueriesList,
} from '../../../../store/actions/query-tracker/queriesList';
import {useUpdater} from '../../../../hooks/use-updater';
import {QUERY_POLLING_INTERVAL} from '../../../../constants/queries';
import {prepareHistoryItems} from './adapters';
import {matchesHistoryFilters} from './matchesHistoryFilters';
import i18n from './i18n';

const MAX_PAGES_WITHOUT_MATCHES = 5;

export function useHistoryList(search: string | undefined) {
    const dispatch = useDispatch();
    const queries = useSelector(selectQueriesList);
    const filters = useSelector(selectQueriesFilters);
    const {states, engines, executionModes} = filters;
    const cluster = useSelector(selectCluster);
    const loading = useSelector(selectIsQueriesListLoading);
    const hasLoaded = useSelector(selectHasQueriesListLoaded);
    const error = useSelector(selectQueriesListError);
    const morePages = useSelector(selectHasNextPage);
    const hasMore =
        morePages && states?.length !== 0 && engines?.length !== 0 && executionModes?.length !== 0;
    const fullTextSearch = useSelector(selectIsFullTextSearchMode);
    const noNameTitle = i18n('field_no-name');

    const update = useCallback(() => {
        dispatch(requestQueriesList(true));
    }, [dispatch]);
    useUpdater(update, {timeout: QUERY_POLLING_INTERVAL});

    const items = useMemo(
        () =>
            prepareHistoryItems({
                queries: queries.filter((query) => matchesHistoryFilters(query, filters)),
                cluster,
                fullTextSearch,
                filter: search,
                noNameTitle,
                sharedQueryAco: SHARED_QUERY_ACO,
            }),
        [queries, filters, cluster, fullTextSearch, search, noNameTitle],
    );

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
