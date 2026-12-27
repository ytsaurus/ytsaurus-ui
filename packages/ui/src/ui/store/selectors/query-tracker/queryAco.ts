import intersection_ from 'lodash/intersection';
import {type SelectOption} from '@gravity-ui/uikit';
import {type RootState} from '../../reducers';
import {selectSettingsData} from '../settings/settings-base';
import {createSelector} from 'reselect';
import {selectClusterUiConfig} from '../global';
import {
    selectAvailableYql,
    selectDefaultYqlVersion,
    selectQueryTrackerInfo,
    selectSpytEnginesInfo,
} from './queryTrackerEnginesInfo';

export const DEFAULT_QUERY_ACO = 'nobody';
export const SHARED_QUERY_ACO = 'everyone-share';

export const selectEffectiveApiStage = (state: RootState) => {
    return state.queryTracker?.aco?.data?.query_tracker_stage ?? 'production';
};

const selectAcoState = (state: RootState) => state.queryTracker.aco;

export {selectAvailableYql, selectDefaultYqlVersion, selectQueryTrackerInfo, selectSpytEnginesInfo};

export const selectQueryTrackerInfoClusters = (state: RootState) =>
    state.queryTracker.aco.data.clusters;

export const selectLastSelectedACONamespaces = (state: RootState) => {
    const stage = selectEffectiveApiStage(state);

    return selectSettingsData(state)[`qt-stage::${stage}::queryTracker::lastSelectedACOs`] ?? [];
};

export const selectQueryACOOptions = (state: RootState): SelectOption[] => {
    const aco = new Set(
        intersection_(
            selectLastSelectedACONamespaces(state),
            selectAcoState(state).data.access_control_objects,
        ).concat(selectAcoState(state).data.access_control_objects),
    );

    return [...aco].map((text) => ({value: text, content: text}));
};

export const selectIsSupportedQtACO = (state: RootState) =>
    selectAcoState(state).data.supported_features?.access_control;

export const selectIsMultipleAco = (state: RootState) =>
    Boolean(selectAcoState(state).data.supported_features?.multiple_aco);

export const selectIsSupportedTutorials = (state: RootState) =>
    Boolean(selectAcoState(state).data.supported_features?.tutorials);

export const selectFullTextSearchSupported = (state: RootState) => {
    const {new_search, new_search_on_proxies} = selectAcoState(state).data.supported_features || {};
    return Boolean(new_search) && Boolean(new_search_on_proxies);
};

export const selectAvailableAco = (state: RootState) =>
    selectAcoState(state).data.access_control_objects;

export const selectIsQueryTrackerInfoLoading = (state: RootState) => selectAcoState(state).loading;

const selectQueryDraftYqlVersion = (state: RootState) =>
    state.queryTracker.query.draft.settings?.yql_version;

export const selectEffectiveYqlVersion = createSelector(
    [selectQueryDraftYqlVersion, selectDefaultYqlVersion],
    (draftVersion, defaultVersion) => draftVersion || defaultVersion,
);

export const selectIsSupportedShareQuery = createSelector(
    [selectIsMultipleAco, selectAvailableAco],
    (isMultipleAco, aco) => {
        return isMultipleAco && aco.includes(SHARED_QUERY_ACO);
    },
);

export const selectClusterDefaultQueryACO = (state: RootState) => {
    const queryTrackerDefaultACO = selectClusterUiConfig(state)?.query_tracker_default_aco;
    const stage = selectEffectiveApiStage(state);

    return (queryTrackerDefaultACO && queryTrackerDefaultACO[stage]) || DEFAULT_QUERY_ACO;
};

export const selectUserDefaultQueryACO = (state: RootState) => {
    const stage = selectEffectiveApiStage(state);

    return selectSettingsData(state)[`qt-stage::${stage}::queryTracker::defaultACO`];
};

export const selectDefaultQueryACO = (state: RootState) => {
    return selectUserDefaultQueryACO(state) ?? selectClusterDefaultQueryACO(state);
};
