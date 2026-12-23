import {type PayloadAction, createSlice} from '@reduxjs/toolkit';

import {RESET_STORE_BEFORE_CLUSTER_CHANGE} from '../../../constants/utils';
import {updateListState} from './queryListSlice';

export const EDITOR_TAB_ID = 'current-query';

export type ComparisonQuery = {
    id: string;
    title: string;
};

export type ComparisonTab = {
    id: string;
    baseline: ComparisonQuery;
    competitor: ComparisonQuery;
    mode: 'split' | 'unified';
};

type WorkspaceState = {
    activeTabId: string;
    comparisons: ComparisonTab[];
    nextId: number;
};

const initialState: WorkspaceState = {
    activeTabId: EDITOR_TAB_ID,
    comparisons: [],
    nextId: 1,
};

type ComparisonPair = {
    baseline: ComparisonQuery;
    competitor: ComparisonQuery;
};

const queryWorkspaceSlice = createSlice({
    name: 'queryWorkspace',
    initialState,
    reducers: {
        openComparison(state, {payload}: PayloadAction<ComparisonPair>) {
            const id = `comparison-${state.nextId++}`;
            state.comparisons.push({...payload, id, mode: 'split'});
            state.activeTabId = id;
        },
        changeComparison(state, {payload}: PayloadAction<ComparisonTab>) {
            const index = state.comparisons.findIndex(({id}) => id === payload.id);
            if (index !== -1) {
                state.comparisons[index] = payload;
            }
        },
        selectWorkspaceTab(state, {payload}: PayloadAction<string>) {
            state.activeTabId = payload;
        },
        closeComparison(state, {payload}: PayloadAction<string>) {
            const index = state.comparisons.findIndex(({id}) => id === payload);
            if (index === -1) {
                return;
            }

            state.comparisons.splice(index, 1);
            if (state.activeTabId === payload) {
                const next = state.comparisons[index] ?? state.comparisons[index - 1];
                state.activeTabId = next?.id ?? EDITOR_TAB_ID;
            }
        },
        resetQueryWorkspace: () => initialState,
    },
    extraReducers: (builder) => {
        builder.addCase(RESET_STORE_BEFORE_CLUSTER_CHANGE, () => initialState);
        builder.addCase(updateListState, (state, {payload: {items}}) => {
            if (!items?.length || !state.comparisons.length) {
                return;
            }

            // Retain the latest title when a filter removes a query from history.
            const titles = new Map(
                items.map(({id, annotations}) => [id, annotations?.title ?? '']),
            );
            for (const {baseline, competitor} of state.comparisons) {
                for (const query of [baseline, competitor]) {
                    query.title = titles.get(query.id) ?? query.title;
                }
            }
        });
    },
});

export const {
    openComparison,
    changeComparison,
    selectWorkspaceTab,
    closeComparison,
    resetQueryWorkspace,
} = queryWorkspaceSlice.actions;

export const queryWorkspaceReducer = queryWorkspaceSlice.reducer;
