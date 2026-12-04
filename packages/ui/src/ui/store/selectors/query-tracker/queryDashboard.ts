import {createSelector} from 'reselect';
import type {RootState} from '../../reducers';
import type {QueryItem} from '../../../types/query-tracker/api';
import {readDashboard} from '../../../utils/query-tracker/dashboardConfig';
import {selectCluster} from '../global/cluster';
import {selectCurrentUserName} from '../global/username';
import {selectQueryTrackerRequestOptions} from './query';

export const selectQueryDashboardKey = (state: RootState, queryId: string, resultIndex: number) =>
    JSON.stringify([
        selectCluster(state),
        selectQueryTrackerRequestOptions(state).stage,
        selectCurrentUserName(state),
        queryId,
        resultIndex,
    ]);

export const selectQueryDashboardDraft = (
    state: RootState,
    query: QueryItem,
    resultIndex: number,
) => state.queryTracker.queryDashboard[selectQueryDashboardKey(state, query.id, resultIndex)];

const selectSavedDashboardConfig = createSelector(
    [
        (_state: RootState, query: QueryItem) => query.annotations?.dashboardChartsConfig,
        (_state: RootState, _query: QueryItem, resultIndex: number) => resultIndex,
    ],
    readDashboard,
);

export const selectQueryDashboardConfig = createSelector(
    [selectQueryDashboardDraft, selectSavedDashboardConfig],
    (draft, savedConfig) => draft?.config ?? savedConfig,
);
