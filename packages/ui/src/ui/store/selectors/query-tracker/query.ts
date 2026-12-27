import forOwn_ from 'lodash/forOwn';
import {createSelector} from 'reselect';
import {type RootState} from '../../reducers';
import {QueryStatus} from '../../../types/query-tracker';
import {
    type DraftQuery,
    type QTRequestOptions,
    type QueryItem,
    isSingleProgress,
} from '../../../types/query-tracker/api';
import {
    selectDisableCliqueReadinessCheck,
    selectSettingQueryTrackerStage,
    selectSettingQueryTrackerYQLAgentStage,
} from '../settings/settings-ts';
import {getQueryTrackerStage} from '../../../config';
import {type QTEditorError, isQTEditorError} from '../../../types/query-tracker/editor';
import {type YTError} from '../../../types';
import {isYTError} from '../../../../shared/utils';
import {getQueryDiagnostics} from '../../../types/query-tracker/query';
import {selectQueryTrackerInfo} from './queryTrackerEnginesInfo';
import {selectQueryResults} from './queryResult';
import {selectDefaultQueryACO, selectIsMultipleAco} from './queryAco';
import {QueryEngine, QueryEnginesNames} from '../../../../shared/constants/engines';
import {selectClusterSupportedEngines} from '../global';
import isEmpty_ from 'lodash/isEmpty';

const QT_STAGE = getQueryTrackerStage();
const selectQueryState = (state: RootState) => state.queryTracker.query;

export {DEFAULT_QUERY_ACO, SHARED_QUERY_ACO, selectEffectiveApiStage} from './queryAco';

export const selectQuerySessionRevision = (state: RootState) =>
    selectQueryState(state).sessionRevision;

export const selectQuerySubmitting = (state: RootState) => {
    const query = selectQueryState(state);
    return (
        query.submittingRevision !== undefined && query.submittingRevision === query.sessionRevision
    );
};

export const selectQuery = (state: RootState) => selectQueryState(state).queryItem;
export const selectQueryId = (state: RootState) => selectQueryState(state).queryItem?.id;
export const selectQueryAnnotations = (state: RootState) =>
    selectQueryState(state).queryItem?.annotations;
export const selectQueryGetParams = (state: RootState) => selectQueryState(state).params;
export const selectQueryProgress = (state: RootState) => selectQuery(state)?.progress;

export const selectQueryDraft = (state: RootState) => selectQueryState(state).draft;
export const selectQueryDraftSettings = (state: RootState) =>
    selectQueryState(state).draft.settings || {};
export const selectQueryDraftCluster = (state: RootState) =>
    selectQueryDraft(state).settings?.cluster;

export const selectQueryFiles = (state: RootState) => selectQueryState(state).draft.files;
export const selectQuerySecrets = (state: RootState) => selectQueryState(state).draft.secrets;

export const selectQueryText = (state: RootState) => selectQueryState(state).draft.query;

export const selectQueryEngine = (state: RootState) => selectQueryState(state).draft.engine;

export const selectIsQueryLoading = (state: RootState) =>
    selectQueryState(state).state === 'loading';

export const selectCliqueMap = (state: RootState) => selectQueryState(state).cliqueMap;
export const selectCliqueLoading = (state: RootState) => selectQueryState(state).cliqueLoading;
export const selectClusterLoading = (state: RootState) => selectQueryState(state).clusterLoading;

export const selectQueryItem = (state: RootState) => selectQueryState(state).queryItem;

export const selectIsQueryExecuted = (state: RootState): boolean => {
    const queryItem = selectQueryItem(state);
    // TODO: Use real query's state
    return Boolean(queryItem?.id) && queryItem?.state !== QueryStatus.DRAFT;
};

export const selectCurrentQuery = (state: RootState) => selectQueryState(state).queryItem;

export const selectIsQueryButtonActive = createSelector(
    [
        selectQueryEngine,
        selectQueryDraftSettings,
        selectCliqueMap,
        selectDisableCliqueReadinessCheck,
    ],
    (engine, settings, cliqueMap, disableCliqueReadinessCheck) => {
        const isChyt = engine === QueryEngine.CHYT;
        if (!isChyt) return true;

        if (disableCliqueReadinessCheck) return true;

        const {clique, cluster} = settings;
        if (!clique || !cluster) return true;

        if (isEmpty_(cliqueMap)) {
            return true;
        }

        if (cluster in cliqueMap) {
            const chytList = cliqueMap[cluster]?.chyt;
            if (!chytList) {
                return false;
            }

            const currentClique = chytList.find((i) => i.alias === clique);
            if (!currentClique) return false;

            return currentClique.state === 'active' && currentClique.health === 'good';
        }

        return false;
    },
);

export const selectShouldPollCliqueWhenInactive = createSelector(
    [selectQueryEngine, selectQueryDraftSettings, selectIsQueryButtonActive],
    (engine, settings, isRunButtonActive) => {
        return (
            engine === QueryEngine.CHYT &&
            Boolean(settings?.clique && settings?.cluster) &&
            !isRunButtonActive
        );
    },
);

export const selectIsQueryDraftEditted = createSelector(
    [selectQuery, selectQueryDraft],
    (query, draft) => {
        return query?.query !== draft.query;
    },
);

export const selectHasLoadedQueryItem = (state: RootState) => {
    const queryItem = selectQueryState(state).queryItem;
    return Boolean(queryItem?.id);
};

export const selectSupportedEnginesOptions = createSelector(
    [selectClusterSupportedEngines],
    (supportedEngines) => {
        const items = Object.entries(supportedEngines).filter(([_, supported]) => supported);

        return items.map(([key]) => {
            return {
                value: key,
                text: QueryEnginesNames[key as QueryEngine],
                content: QueryEnginesNames[key as QueryEngine],
            };
        });
    },
);

export const selectQueryTrackerRequestOptions = createSelector(
    [selectSettingQueryTrackerStage, selectSettingQueryTrackerYQLAgentStage],
    (stage, yqlAgentStage) => {
        const res: QTRequestOptions = {
            stage: stage || QT_STAGE,
            yqlAgentStage,
        };
        return res;
    },
);

export const selectQueryDiagnostics = createSelector(
    [selectCurrentQuery, selectQueryTrackerInfo],
    getQueryDiagnostics,
);

export const selectQueryEditorErrors = (state: RootState): QTEditorError[] => {
    const {useIssues, root} = selectQueryDiagnostics(state);
    const res: QTEditorError[] = [];
    const collectQTEditorErrors = (error: YTError<{attributes?: object}>, isIssue = false) => {
        if (isQTEditorError(error)) {
            res.push(isIssue ? {...error, markerSeverity: error.attributes.severity} : error);
        }
        if (error.inner_errors && error.inner_errors.length !== 0) {
            error.inner_errors.forEach((inner_error) =>
                collectQTEditorErrors(inner_error, isIssue),
            );
        }
    };

    const {error, id} = selectQueryState(state).draft;
    if (!useIssues && isYTError(error)) {
        collectQTEditorErrors(error);
    }
    if (id && !selectIsQueryDraftEditted(state)) {
        const results = selectQueryResults(state, id);
        if (results) {
            forOwn_(results, (value) => {
                if (value.state === 'error' && isYTError(value.error)) {
                    collectQTEditorErrors(value.error);
                }
            });
        }
    }
    if (root) {
        collectQTEditorErrors(root, useIssues);
    }

    return res;
};

export const selectIsQueryTextDirty = (state: RootState) =>
    state.queryTracker.query.dirtySinceLastSubmit;

const getAco = (
    defaultACO: string,
    isMultipleAco: boolean,
    state?: QueryItem | DraftQuery,
): string[] => {
    if (isMultipleAco) return state?.access_control_objects ?? [defaultACO];

    return state?.access_control_object ? [state?.access_control_object] : [defaultACO];
};

export const selectCurrentQueryACO = (state: RootState) => {
    const defaultACO = selectDefaultQueryACO(state);

    return getAco(defaultACO, selectIsMultipleAco(state), state.queryTracker.query?.queryItem);
};

export const selectCurrentDraftQueryACO = createSelector(
    [selectDefaultQueryACO, selectIsMultipleAco, selectQueryDraft],
    (defaultACO, isMultipleAco, draft) => getAco(defaultACO, isMultipleAco, draft),
);

export const selectQuerySingleProgress = createSelector([selectQueryProgress], (progress) => {
    if (!isSingleProgress(progress)) return {};
    return progress;
});

export const selectProgressYQLStatistics = (state: RootState) => {
    const progress = selectQueryProgress(state);

    if (!isSingleProgress(progress)) return undefined;

    return progress.yql_statistics;
};

export const selectCurrentSecretIds = createSelector([selectQuerySecrets], (secrets) => {
    return secrets.map((secret) => secret.id);
});
