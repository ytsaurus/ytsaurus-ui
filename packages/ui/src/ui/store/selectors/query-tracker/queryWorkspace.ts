import {type RootState} from '../../reducers';

export const selectQueryWorkspace = (state: RootState) => state.queryTracker.workspace;
export const selectActiveWorkspaceTabId = (state: RootState) =>
    selectQueryWorkspace(state).activeTabId;
