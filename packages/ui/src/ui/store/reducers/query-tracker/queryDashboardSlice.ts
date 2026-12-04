import {type PayloadAction, createSlice} from '@reduxjs/toolkit';
import type {DashboardConfig} from '../../../utils/query-tracker/dashboardConfig';

type DashboardDraft = {
    config: DashboardConfig;
    saveState: 'saved' | 'saving' | 'error';
    saveId?: string;
};
type DashboardState = Record<string, DashboardDraft | undefined>;
const initialState: DashboardState = {};

const queryDashboardSlice = createSlice({
    name: 'queryDashboard',
    initialState,
    reducers: {
        setDashboardDraft(
            state,
            {payload}: PayloadAction<{key: string; config: DashboardConfig; saveId?: string}>,
        ) {
            state[payload.key] = {
                config: payload.config,
                saveState: payload.saveId ? 'saving' : 'saved',
                saveId: payload.saveId,
            };
        },
        finishDashboardSave(
            state,
            {payload}: PayloadAction<{key: string; saveId: string; failed: boolean}>,
        ) {
            const draft = state[payload.key];
            // Every queued write must finish, but only the latest can settle the editor.
            if (!draft || draft.saveId !== payload.saveId) {
                return;
            }
            if (payload.failed) {
                draft.saveState = 'error';
            } else {
                delete state[payload.key];
            }
        },
        clearTemporaryDashboard(state, {payload}: PayloadAction<string>) {
            if (!state[payload]?.saveId) {
                delete state[payload];
            }
        },
    },
});

export const {setDashboardDraft, finishDashboardSave, clearTemporaryDashboard} =
    queryDashboardSlice.actions;
export const queryDashboardReducer = queryDashboardSlice.reducer;
