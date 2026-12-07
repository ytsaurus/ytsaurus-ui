import {type RootState} from '../../reducers';

export const selectQueryResultTabs = (state: RootState) => state.queryTracker.tabs.tabs;
export const selectActiveQueryResultTab = (state: RootState) => state.queryTracker.tabs.activeTabId;
export const selectUserChangedQueryResultTab = (state: RootState) =>
    state.queryTracker.tabs.userChangeTab;
