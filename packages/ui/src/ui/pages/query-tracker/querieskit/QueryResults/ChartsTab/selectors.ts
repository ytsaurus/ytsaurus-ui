import {createSelector} from 'reselect';

import type {RootState} from '../../../../../store/reducers';
import type {QueryItem} from '../../../../../types/query-tracker/api';
import {QueryResultState} from '../../../../../types/query-tracker/queryResult';
import {selectCurrentUserName} from '../../../../../store/selectors/global/username';
import {
    selectQueryReadyResult,
    selectQueryResult,
} from '../../../../../store/selectors/query-tracker/queryResult';
import {readDashboard} from '../../../../../utils/query-tracker/dashboardConfig';
import {prepareChartSource} from './adapters';

const selectResult = (state: RootState, query: QueryItem, resultIndex: number) =>
    selectQueryResult(state, query.id, resultIndex);

const selectReadyResult = (state: RootState, query: QueryItem, resultIndex: number) =>
    selectQueryReadyResult(state, query.id, resultIndex);

const selectChartFields = createSelector(selectReadyResult, prepareChartSource);
const selectSavedConfig = createSelector(
    [
        (_state: RootState, query: QueryItem) => query.annotations?.dashboardChartsConfig,
        (_state: RootState, _query: QueryItem, resultIndex: number) => resultIndex,
    ],
    readDashboard,
);

export const selectChartsTabData = createSelector(
    [
        selectResult,
        selectCurrentUserName,
        (_state: RootState, query: QueryItem) => query.user,
        selectSavedConfig,
        selectChartFields,
    ],
    (result, user, author, savedConfig, chartFields) => ({
        loading: !result?.resultReady,
        error: result?.state === QueryResultState.Error ? result.error : undefined,
        canSave: user === author,
        partialData: Boolean(
            result?.resultReady &&
            (result.meta.is_truncated ||
                result.results.length < result.meta.data_statistics.row_count),
        ),
        savedConfig,
        chartFields,
    }),
);
