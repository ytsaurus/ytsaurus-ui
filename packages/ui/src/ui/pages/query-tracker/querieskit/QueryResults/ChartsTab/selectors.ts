import {createSelector} from 'reselect';

import type {RootState} from '../../../../../store/reducers';
import type {QueryItem} from '../../../../../types/query-tracker/api';
import {QueryResultState} from '../../../../../types/query-tracker/queryResult';
import {selectCurrentUserName} from '../../../../../store/selectors/global/username';
import {
    selectQueryReadyResult,
    selectQueryResult,
} from '../../../../../store/selectors/query-tracker/queryResult';
import {
    selectQueryDashboardConfig,
    selectQueryDashboardDraft,
} from '../../../../../store/selectors/query-tracker/queryDashboard';
import {prepareChartSource} from './adapters';

const selectResult = (state: RootState, query: QueryItem, resultIndex: number) =>
    selectQueryResult(state, query.id, resultIndex);

const selectReadyResult = (state: RootState, query: QueryItem, resultIndex: number) =>
    selectQueryReadyResult(state, query.id, resultIndex);

const selectChartFields = createSelector(selectReadyResult, prepareChartSource);
export const selectChartsTabData = createSelector(
    [
        selectResult,
        selectCurrentUserName,
        (_state: RootState, query: QueryItem) => query.user,
        selectQueryDashboardConfig,
        selectQueryDashboardDraft,
        selectChartFields,
    ],
    (result, user, author, config, draft, chartFields) => ({
        loading: !result?.resultReady,
        error: result?.state === QueryResultState.Error ? result.error : undefined,
        canSave: user === author,
        partialData: Boolean(
            result?.resultReady &&
            (result.meta.is_truncated ||
                result.results.length < result.meta.data_statistics.row_count),
        ),
        config,
        saveState: draft?.saveState ?? 'saved',
        chartFields,
    }),
);
