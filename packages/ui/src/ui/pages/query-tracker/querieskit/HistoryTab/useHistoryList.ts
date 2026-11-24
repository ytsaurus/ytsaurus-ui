import {useCallback, useMemo} from 'react';

import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {
    selectHasNextPage,
    selectHasQueriesListLoaded,
    selectIsFullTextSearchMode,
    selectIsQueriesListLoading,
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
import i18n from './i18n';

export function useHistoryList(search: string | undefined) {
    const dispatch = useDispatch();
    const queries = useSelector(selectQueriesList);
    const cluster = useSelector(selectCluster);
    const loading = useSelector(selectIsQueriesListLoading);
    const hasLoaded = useSelector(selectHasQueriesListLoaded);
    const error = useSelector(selectQueriesListError);
    const hasMore = useSelector(selectHasNextPage);
    const fullTextSearch = useSelector(selectIsFullTextSearchMode);
    const noNameTitle = i18n('field_no-name');

    const update = useCallback(() => {
        dispatch(requestQueriesList(true));
    }, [dispatch]);
    useUpdater(update, {timeout: QUERY_POLLING_INTERVAL});

    const items = useMemo(
        () =>
            prepareHistoryItems({
                queries,
                cluster,
                fullTextSearch,
                filter: search,
                noNameTitle,
                sharedQueryAco: SHARED_QUERY_ACO,
            }),
        [queries, cluster, fullTextSearch, search, noNameTitle],
    );

    return {
        items,
        loading: loading || (!hasLoaded && !error),
        error,
        onRetry: () => dispatch(requestQueriesList()),
        hasMore,
        onLoadMore: () => {
            if (hasMore && !loading && !error) {
                dispatch(loadNextQueriesList());
            }
        },
    };
}
