import {nanoid} from '@reduxjs/toolkit';
import type {ThunkAction} from 'redux-thunk';
import type {AnyAction} from 'redux';

import type {RootState} from '../../reducers';
import type {QueryItem} from '../../../types/query-tracker/api';
import {selectCurrentUserName} from '../../selectors/global/username';
import {
    selectQueryDashboardConfig,
    selectQueryDashboardKey,
} from '../../selectors/query-tracker/queryDashboard';
import {
    finishDashboardSave,
    setDashboardDraft,
} from '../../reducers/query-tracker/queryDashboardSlice';
import {type DashboardConfig, updateDashboard} from '../../../utils/query-tracker/dashboardConfig';
import {saveQueryAnnotations} from './queryAnnotations';

type DashboardParams = {query: QueryItem; resultIndex: number};

export function saveQueryDashboardConfig({
    query,
    resultIndex,
}: DashboardParams): ThunkAction<Promise<void>, RootState, unknown, AnyAction> {
    return async (dispatch, getState) => {
        const state = getState();
        const user = selectCurrentUserName(state);
        if (query.user !== user) {
            return;
        }
        const config = selectQueryDashboardConfig(state, query, resultIndex);
        const key = selectQueryDashboardKey(state, query.id, resultIndex);
        const saveId = nanoid();
        dispatch(setDashboardDraft({key, config, saveId}));

        try {
            await dispatch(
                saveQueryAnnotations(query.id, (currentQuery) => {
                    if (currentQuery.user !== user) {
                        throw new Error('Only the query author can save chart settings');
                    }
                    return {
                        dashboardChartsConfig: updateDashboard(
                            currentQuery.annotations?.dashboardChartsConfig,
                            resultIndex,
                            config,
                        ),
                    };
                }),
            );
            dispatch(finishDashboardSave({key, saveId, failed: false}));
        } catch {
            dispatch(finishDashboardSave({key, saveId, failed: true}));
        }
    };
}

export function changeQueryDashboardConfig({
    query,
    resultIndex,
    patch,
}: DashboardParams & {patch: Partial<DashboardConfig>}): ThunkAction<
    void,
    RootState,
    unknown,
    AnyAction
> {
    return (dispatch, getState) => {
        const state = getState();
        const config = selectQueryDashboardConfig(state, query, resultIndex);
        const next = {...config, ...patch};
        if (patch.charts) {
            const ids = new Set(patch.charts.map(({id}) => id));
            next.layout = next.layout.filter(({i}) => ids.has(i));
        }
        if (JSON.stringify(next) === JSON.stringify(config)) {
            return;
        }
        const key = selectQueryDashboardKey(state, query.id, resultIndex);
        dispatch(setDashboardDraft({key, config: next}));
        dispatch(saveQueryDashboardConfig({query, resultIndex}));
    };
}
