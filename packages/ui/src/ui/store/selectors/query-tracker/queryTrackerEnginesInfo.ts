import {createSelector} from 'reselect';

import {type RootState} from '../../reducers';
import {QueryEngine} from '../../../../shared/constants/engines';

export const selectQueryTrackerInfo = (state: RootState) => state.queryTracker.aco.data;

export const selectAvailableYql = createSelector([selectQueryTrackerInfo], (qtInfo) => {
    const versions = qtInfo?.engines_info?.yql?.available_yql_versions;
    return Array.isArray(versions) ? versions : [];
});

export const selectDefaultYqlVersion = createSelector([selectQueryTrackerInfo], (qtInfo) => {
    return qtInfo?.engines_info?.yql?.default_yql_ui_version;
});

export const selectSpytEnginesInfo = (state: RootState) => {
    return selectQueryTrackerInfo(state)?.engines_info?.spyt;
};

export const selectAvailableSpytConnect = (state: RootState) => {
    return Boolean(selectSpytEnginesInfo(state));
};

export const selectFlytEnginesInfo = (state: RootState) => {
    return selectQueryTrackerInfo(state)?.engines_info?.flyt;
};

export const selectFlytDefaultSettings = (state: RootState) => {
    return selectFlytEnginesInfo(state)?.default_settings ?? {};
};

export const selectQueryTrackerInfoLoaded = (state: RootState) => state.queryTracker.aco.loaded;

export const selectSpytDefaultSettings = createSelector(
    [
        (state: RootState) => selectSpytEnginesInfo(state)?.default_settings,
        selectQueryTrackerInfoLoaded,
    ],
    (defaultSettings, loaded) => {
        if (!loaded || !defaultSettings || !Object.keys(defaultSettings).length) {
            return {};
        }

        return defaultSettings;
    },
);

// The settings a new query of the engine starts with.
export const selectEngineDefaultSettings = (state: RootState, engine?: QueryEngine) => {
    if (engine === QueryEngine.SPYT) {
        return selectSpytDefaultSettings(state);
    }
    if (engine === QueryEngine.FLYT) {
        return selectFlytDefaultSettings(state);
    }
    return {};
};
