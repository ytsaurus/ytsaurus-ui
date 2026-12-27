import {createSelector} from 'reselect';
import {type RootState} from '../../reducers';
import {type QueryTab} from '../../reducers/query-tracker/queryTabsSlice';
import {QueryStatus} from '../../../types/query-tracker';
import i18n from '../../actions/query-tracker/queryTabs/i18n';
import {selectCurrentQuery, selectQueryDiagnostics} from './query';

export const selectQueryResultTabs = createSelector(
    [
        (state: RootState) => state.queryTracker.tabs.tabs,
        (state: RootState) => selectCurrentQuery(state)?.state,
        selectQueryDiagnostics,
    ],
    (tabs, status, {useIssues, root}): QueryTab[] => {
        if (!useIssues || !root || status === QueryStatus.FAILED) {
            return tabs;
        }

        return [...tabs, {id: 'error', title: i18n('title_issues')}];
    },
);

export const selectActiveQueryResultTab = (state: RootState) => state.queryTracker.tabs.activeTabId;
export const selectUserChangedQueryResultTab = (state: RootState) =>
    state.queryTracker.tabs.userChangeTab;
