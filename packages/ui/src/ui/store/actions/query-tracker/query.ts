import {createQueryUrl} from '../../../pages/query-tracker/utils/navigation';
import {type AnyAction} from 'redux';
import {type ThunkAction} from 'redux-thunk';
import {v4 as uuidv4} from 'uuid';
import {type RootState} from '../../reducers';
import {selectCluster} from '../../selectors/global';
import {QueryEngine} from '../../../../shared/constants/engines';
import {
    type DraftQuery,
    type QueryItem,
    abortQuery,
    addACOToLastSelected,
    generateQueryFromTable,
    getQuery,
    startQuery,
    updateACOQuery,
} from './api';
import {requestQueriesList} from './queriesList';
import {
    SHARED_QUERY_ACO,
    selectCurrentDraftQueryACO,
    selectCurrentQuery,
    selectQuery,
    selectQueryDraft,
    selectQueryDraftSettings,
    selectQueryEngine,
    selectQuerySessionRevision,
    selectQuerySubmitting,
} from '../../selectors/query-tracker/query';
import {getAppBrowserHistory} from '../../window-store';
import {
    type QueryState,
    type RequestQueryAction,
    type RestoreQueryDirtyAfterSubmit,
    type SetDirtySubmit,
    type SetQueryAction,
    type SetQueryCliqueLoading,
    type SetQueryClusterClique,
    type SetQueryClusterLoading,
    type SetQueryErrorLoadAction,
    type SetQueryPatchAction,
    type SetQueryReadyAction,
    type SetQuerySubmitting,
    type UpdateDraftAction,
} from '../../reducers/query-tracker/query';
import {wrapApiPromiseByToaster} from '../../../utils/utils';
import {prepareQueryPlanIds} from '../../../types/query-tracker/query';
import {chytApiAction, spytApiAction} from '../../../utils/strawberryControllerApi';
import {selectSettingQueryTrackerStage} from '../../selectors/settings/settings-ts';
import {
    selectDefaultQueryACO,
    selectDefaultYqlVersion,
    selectEffectiveYqlVersion,
    selectIsMultipleAco,
} from '../../selectors/query-tracker/queryAco';
import UIFactory from '../../../UIFactory';

import {
    REQUEST_QUERY,
    RESTORE_QUERY_DIRTY_AFTER_SUBMIT,
    SET_DIRTY_SUBMIT,
    SET_QUERY,
    SET_QUERY_CLIQUE_LOADING,
    SET_QUERY_CLUSTER_CLIQUE,
    SET_QUERY_CLUSTER_LOADING,
    SET_QUERY_PATCH,
    SET_QUERY_READY,
    SET_QUERY_SUBMITTING,
    SET_SUPPORTED_ENGINE,
    UPDATE_ACO_QUERY,
    UPDATE_DRAFT,
} from '../../reducers/query-tracker/query-tracker-contants';
import {loadVisualization} from './queryChart';
import {type CliqueInfo} from '../../reducers/cliques/list';
import {
    selectLastUserChoiceQueryChytClique,
    selectLastUserChoiceQueryDiscoveryPath,
    selectLastUserChoiceQueryEngine,
    selectSettingsQueryTrackerNewQueriesView,
} from '../../selectors/settings/settings-queries';

import {getClusterParams, prepareClusterUiConfig} from '../cluster-params';
import {RumWrapper} from '../../../rum/rum-wrap-api';
import {RumMeasureTypes} from '../../../rum/rum-measure-types';
import {type ClusterUiConfig} from '../../../../shared/yt-types';
import {setSettingByKey} from '../settings';
import {selectClusterConfigs} from '../../selectors/query-tracker/queryNavigation';
import {selectQueryResultGlobalSettings} from '../../selectors/query-tracker/queryResult';
import {createTableSelect} from '../../../pages/query-tracker/Navigation/helpers/createTableSelect';
import {
    type ResetQueryTabsAction,
    resetQueryTabs,
} from '../../reducers/query-tracker/queryTabsSlice';
import {resetQueryFilesForm} from '../../reducers/query-tracker/queryFilesFormSlice';
import {updateQueryTabs} from './queryTabs/queryTabs';
import {
    selectAvailableSpytConnect,
    selectSpytDefaultSettings,
} from '../../selectors/query-tracker/queryTrackerEnginesInfo';

type AsyncAction = ThunkAction<void, RootState, unknown, any>;

const checkCliqueControllerIsSupported =
    (clusterId: string, engine: QueryEngine): AsyncAction =>
    async (dispatch) => {
        const supportedControllers = await getCliqueControllerSupportByCluster(clusterId);

        if (
            (engine === QueryEngine.SPYT && !supportedControllers.spyt) ||
            (engine === QueryEngine.CHYT && !supportedControllers.chyt)
        ) {
            dispatch(updateQueryDraft({engine: QueryEngine.YQL}));
        }

        dispatch({
            type: SET_SUPPORTED_ENGINE,
            data: supportedControllers,
        });
    };

export const setCurrentClusterToQuery = (): AsyncAction => async (dispatch, getState) => {
    const state = getState();
    const cluster = selectCluster(state);
    const {settings, engine} = selectQueryDraft(state);

    if (settings && 'cluster' in settings) return;

    dispatch(checkCliqueControllerIsSupported(cluster, engine));
    dispatch(updateQueryDraft({settings: {...settings, cluster}}));
};

export const setUserLastChoice =
    (clearProps?: boolean): AsyncAction =>
    (dispatch, getState) => {
        const state = getState();
        const {settings} = selectQueryDraft(state);
        const engine = selectQueryEngine(state);
        const lastPath = selectLastUserChoiceQueryDiscoveryPath(state);
        const lastClique = selectLastUserChoiceQueryChytClique(state);
        const defaultYqlVersion = selectDefaultYqlVersion(state);
        const isSpytConnectAvailable = selectAvailableSpytConnect(state);

        const newSettings = {...settings};
        if (clearProps) {
            delete newSettings.discovery_group;
            delete newSettings.clique;
        }

        // Settings last choice in SPYT (without Connect)
        if (engine === QueryEngine.SPYT && !isSpytConnectAvailable) {
            const queryHasDiscoveryPath = Boolean(newSettings.discovery_group);
            const shouldUseLastDiscoveryPath = !queryHasDiscoveryPath && Boolean(lastPath);

            if (shouldUseLastDiscoveryPath) {
                newSettings.discovery_group = lastPath;
            }
        }

        // Settings last choice in CHYT
        if (engine === QueryEngine.CHYT) {
            const queryHasClique = Boolean(newSettings.clique);
            const shouldUseLastClique = !queryHasClique && Boolean(lastClique);

            if (shouldUseLastClique) {
                newSettings.clique = lastClique;
            }
        }

        if (engine === QueryEngine.YQL && !settings?.yql_version) {
            if (defaultYqlVersion) {
                newSettings.yql_version = defaultYqlVersion;
            }
        }

        dispatch(updateQueryDraft({settings: newSettings}));
    };

async function getCliqueControllerSupportByCluster(
    cluster: string,
): Promise<QueryState['draft']['supportedEngines']> {
    if (!cluster) {
        return {
            spyt: false,
            chyt: false,
            yql: true,
            ql: true,
        };
    }

    const rumId = new RumWrapper(cluster, RumMeasureTypes.CLUSTER_PARAMS);
    const {data} = await getClusterParams(rumId, cluster);
    const [uiConfigOutput] = prepareClusterUiConfig(data.uiConfig, data.uiDevConfig) as [
        ClusterUiConfig,
    ];

    return {
        yql: true,
        chyt: Boolean(uiConfigOutput.chyt_controller_base_url),
        spyt: Boolean(uiConfigOutput.livy_controller_base_url),
        ql: true,
    };
}

export const loadTablePromptToQuery =
    (
        cluster: string,
        path: string,
        engine: QueryEngine,
        newQuerySettings?: Record<string, string>,
    ): AsyncAction =>
    async (dispatch, getState) => {
        const state = getState();
        const {pageSize} = selectQueryResultGlobalSettings();
        const clusters = selectClusterConfigs(state);

        const clusterConfig = clusters[cluster];
        if (!clusterConfig) return;

        const query = await createTableSelect({clusterConfig, path, engine, limit: pageSize});
        dispatch(createEmptyQuery(engine, query, newQuerySettings));
    };

export const setQueryEngine =
    (engine: QueryEngine): AsyncAction =>
    (dispatch, getState) => {
        const state = getState();
        const {cluster} = selectQueryDraftSettings(state);
        const spytDefaultConfig = selectSpytDefaultSettings(state);

        let newSettings: DraftQuery['settings'] = cluster ? {cluster} : {};
        if (engine === QueryEngine.SPYT) {
            newSettings = {...spytDefaultConfig, ...newSettings};
        }

        dispatch(updateQueryDraft({engine, settings: newSettings}));
    };

export const setQueryCluster =
    (clusterId: string): AsyncAction =>
    async (dispatch, getState) => {
        const state = getState();
        const {settings = {}, engine} = selectQueryDraft(state);

        try {
            dispatch({type: SET_QUERY_CLUSTER_LOADING, data: true});
            await dispatch(checkCliqueControllerIsSupported(clusterId, engine));

            const newSettings = {...settings};
            if (clusterId) {
                newSettings.cluster = clusterId;
            } else {
                delete newSettings['cluster'];
            }
            delete newSettings['clique'];

            dispatch(updateQueryDraft({settings: newSettings}));
            dispatch(setUserLastChoice(true));
        } finally {
            dispatch({type: SET_QUERY_CLUSTER_LOADING, data: false});
        }
    };

export const setQueryClique =
    (alias: string): AsyncAction =>
    (dispatch, getState) => {
        const settings = selectQueryDraftSettings(getState());

        const newSettings = {...settings};
        if (!alias && 'clique' in newSettings) {
            delete newSettings.clique;
        } else {
            newSettings.clique = alias;
        }
        dispatch(updateQueryDraft({settings: newSettings}));
        dispatch(
            setSettingByKey(`local::${settings?.cluster}::queryTracker::lastChytClique`, alias),
        );
    };

export const setQueryYqlVersion =
    (version: string): AsyncAction =>
    (dispatch, getState) => {
        const settings = selectQueryDraftSettings(getState());

        dispatch(updateQueryDraft({settings: {...settings, yql_version: version}}));
    };

export const setQueryPath =
    (newPath: string): AsyncAction =>
    (dispatch, getState) => {
        const settings = selectQueryDraftSettings(getState());
        dispatch(updateQueryDraft({settings: {...settings, discovery_group: newPath}}));
        dispatch(
            setSettingByKey(
                `local::${settings?.cluster}::queryTracker::lastDiscoveryPath`,
                newPath,
            ),
        );
    };

export const loadCliqueByCluster =
    (
        engine: QueryEngine.SPYT | QueryEngine.CHYT,
        cluster: string,
    ): ThunkAction<void, RootState, unknown, SetQueryClusterClique | SetQueryCliqueLoading> =>
    async (dispatch) => {
        const isSpyt = engine === QueryEngine.SPYT;
        const supportedControllers = await getCliqueControllerSupportByCluster(cluster);

        if ((isSpyt && !supportedControllers.spyt) || (!isSpyt && !supportedControllers.chyt))
            return; // Clique selector is not supported on cluster

        dispatch({type: SET_QUERY_CLIQUE_LOADING, data: true});
        const apiAction = isSpyt ? spytApiAction : chytApiAction;
        apiAction('list', cluster, {attributes: ['yt_operation_id', 'state', 'health']}, {})
            .then((data) => {
                const items = data?.result?.map(({$value, $attributes = {}}) => {
                    const clique: CliqueInfo = {
                        alias: $value,
                        yt_operation_id: $attributes.yt_operation_id,
                        state: $attributes.state,
                        health: $attributes.health,
                    };
                    return clique;
                });

                dispatch({
                    type: SET_QUERY_CLUSTER_CLIQUE,
                    data: {cluster, engine, items},
                });
            })
            .catch(() => {
                dispatch({
                    type: SET_QUERY_CLUSTER_CLIQUE,
                    data: {cluster, engine, items: []},
                });
            })
            .finally(() => {
                dispatch({type: SET_QUERY_CLIQUE_LOADING, data: false});
            });
    };

function setQuery(initialQuery: QueryItem): AsyncAction {
    return (dispatch, getState) => {
        const previousSessionRevision = selectQuerySessionRevision(getState());

        dispatch({type: SET_QUERY, data: {initialQuery}});

        // SET_QUERY preserves the session revision when reloading the same query.
        const state = getState();
        if (
            previousSessionRevision !== selectQuerySessionRevision(state) &&
            selectSettingsQueryTrackerNewQueriesView(state)
        ) {
            dispatch(resetQueryFilesForm());
        }
    };
}

export function loadQuery(
    queryId: string,
    config?: {dontReplaceQueryText?: boolean},
): ThunkAction<
    any,
    RootState,
    any,
    SetQueryAction | RequestQueryAction | ResetQueryTabsAction | SetQueryErrorLoadAction
> {
    return async (dispatch, getState) => {
        const state = getState();
        const stage = selectSettingQueryTrackerStage(state);
        dispatch({type: REQUEST_QUERY});
        dispatch(resetQueryTabs());
        try {
            const query = await wrapApiPromiseByToaster(dispatch(getQuery(queryId)), {
                toasterName: 'load_query',
                skipSuccessToast: true,
                errorContent: (error) => {
                    const {code, message} = error;
                    return `[code ${code}]: ${message}${stage ? `. Your stage is set to "${stage}". Reset it and try again` : ''}`;
                },
                errorTitle: `Failed to load query ${stage ? `[stage: ${stage}]` : ''}`,
            });

            query.files = query.files.map((file) => ({...file, id: uuidv4()}));
            const defaultQueryACO = selectDefaultQueryACO(state);
            const queryItem = prepareQueryPlanIds(query, defaultQueryACO);

            if (config?.dontReplaceQueryText) {
                queryItem.query = state.queryTracker.query.draft.query;
            }

            UIFactory.getInlineSuggestionsApi()?.onQueryLoad();
            dispatch(setQuery(queryItem));
            dispatch(loadVisualization());
        } catch (e: unknown) {
            dispatch(createEmptyQuery());
        } finally {
            dispatch(setCurrentClusterToQuery());
            dispatch(setUserLastChoice());
            dispatch(updateQueryTabs());
        }
    };
}

export function updateQueryDraft(data: Partial<QueryState['draft']>): SetQueryPatchAction {
    return {type: SET_QUERY_PATCH, data};
}

export const mergeSpytDefaultSettingsIntoDraft = (): AsyncAction => (dispatch, getState) => {
    const state = getState();

    if (selectQuery(state)?.id) {
        return;
    }

    const engine = selectQueryEngine(state);
    if (engine !== QueryEngine.SPYT) {
        return;
    }

    const spytDefaultSettings = selectSpytDefaultSettings(state);
    if (!Object.keys(spytDefaultSettings).length) {
        return;
    }

    const settings = selectQueryDraftSettings(state) ?? {};
    dispatch(
        updateQueryDraft({
            settings: {...spytDefaultSettings, ...settings},
        }),
    );
};

export function createQueryFromTablePath(
    engine: QueryEngine,
    cluster: string,
    path: string,
    options?: {useDraft?: boolean},
): ThunkAction<
    any,
    RootState,
    any,
    | SetQueryAction
    | RequestQueryAction
    | SetQueryErrorLoadAction
    | SetQueryPatchAction
    | UpdateDraftAction
    | SetQueryReadyAction
    | SetQueryClusterLoading
> {
    return async (dispatch, getState) => {
        dispatch({type: REQUEST_QUERY});
        dispatch({type: SET_QUERY_CLUSTER_LOADING, data: true});

        try {
            const state = getState();
            const defaultQueryACO = selectDefaultQueryACO(state);
            const draft = await wrapApiPromiseByToaster(
                generateQueryFromTable(engine, {cluster, path, defaultQueryACO}),
                {
                    toasterName: 'load_query',
                    skipSuccessToast: true,
                    errorTitle: 'Failed to load query',
                },
            );
            if (draft) {
                if (options?.useDraft) {
                    dispatch({
                        type: UPDATE_DRAFT,
                        data: draft,
                    });
                    dispatch({type: SET_QUERY_READY});
                } else {
                    dispatch(setQuery(draft as QueryItem));
                }
                if (engine === QueryEngine.SPYT) {
                    dispatch(mergeSpytDefaultSettingsIntoDraft());
                }
            } else {
                dispatch(createEmptyQuery(engine));
            }
        } catch (e) {
            dispatch(createEmptyQuery(engine));
        } finally {
            dispatch(checkCliqueControllerIsSupported(cluster, engine));
            dispatch({type: SET_QUERY_CLUSTER_LOADING, data: false});
        }
    };
}

export function createEmptyQuery(
    engine?: QueryEngine,
    query?: string,
    settings?: Record<string, string>,
): ThunkAction<any, RootState, any, SetQueryAction | ResetQueryTabsAction> {
    return (dispatch, getState) => {
        const state = getState();
        const lastEngine = selectLastUserChoiceQueryEngine(state);
        const defaultSpytSettings = selectSpytDefaultSettings(state);

        const initialEngine = engine || lastEngine || QueryEngine.YQL;
        const isSpyt = initialEngine === QueryEngine.SPYT;
        const querySettings = {...(isSpyt ? defaultSpytSettings : {}), ...(settings || {})};

        UIFactory.getInlineSuggestionsApi()?.onQueryCreate();
        dispatch(
            setQuery({
                query: query || '',
                engine: initialEngine,
                settings: querySettings,
            } as QueryItem),
        );
        dispatch(setCurrentClusterToQuery());
        dispatch(setUserLastChoice());
        dispatch(resetQueryTabs());
    };
}

export function runQuery(
    afterCreate?: (query_id: string) => boolean | void,
    options?: {execution_mode: 'validate' | 'optimize'},
): ThunkAction<
    any,
    RootState,
    any,
    SetQueryAction | SetDirtySubmit | SetQuerySubmitting | RestoreQueryDirtyAfterSubmit
> {
    return async (dispatch, getState) => {
        const state = getState();
        if (selectQuerySubmitting(state)) return;
        const revision = selectQuerySessionRevision(state);
        dispatch({type: SET_QUERY_SUBMITTING, data: {revision, pending: true}});
        try {
            const query = selectQueryDraft(state);
            const isMultipleAco = selectIsMultipleAco(state);
            const effectiveACO = selectCurrentDraftQueryACO(state).filter(
                (i) => i !== SHARED_QUERY_ACO,
            );

            const newQuery = {...query};
            if (query.engine === QueryEngine.YQL) {
                newQuery.settings = {
                    ...query.settings,
                    yql_version: selectEffectiveYqlVersion(state),
                };
            }

            if (isMultipleAco) {
                newQuery.access_control_objects = effectiveACO;
            } else {
                newQuery.access_control_object = effectiveACO[0];
            }

            dispatch({
                type: SET_DIRTY_SUBMIT,
                data: false,
            });

            const {query_id} = await wrapApiPromiseByToaster(
                dispatch(startQuery(newQuery, options)),
                {
                    toasterName: 'start_query',
                    skipSuccessToast: true,
                    errorTitle: 'Failed to start query',
                },
            );
            if (selectQuerySessionRevision(getState()) !== revision) return;
            const handled = afterCreate?.(query_id);
            if (!handled) {
                dispatch(loadQuery(query_id));
            }

            dispatch(requestQueriesList(true));
        } catch (error) {
            dispatch({
                type: RESTORE_QUERY_DIRTY_AFTER_SUBMIT,
                data: {
                    revision,
                },
            });
            throw error;
        } finally {
            dispatch({type: SET_QUERY_SUBMITTING, data: {revision, pending: false}});
        }
    };
}

export function abortCurrentQuery(): ThunkAction<any, RootState, any, SetQueryAction> {
    return async (dispatch, getState) => {
        const state = getState();
        const currentQuery = selectCurrentQuery(state);
        if (currentQuery) {
            await wrapApiPromiseByToaster(dispatch(abortQuery({query_id: currentQuery?.id})), {
                toasterName: 'abort_query',
                skipSuccessToast: true,
                errorTitle: 'Failed to abort query',
            });
            dispatch(loadQuery(currentQuery?.id, {dontReplaceQueryText: true}));
            dispatch(requestQueriesList(true));
        }
    };
}

export function goToQuery(query_id: string): ThunkAction<any, RootState, any, never> {
    return (_, getState) => {
        const state = getState();
        const cluster = selectCluster(state);
        const history = getAppBrowserHistory();
        history.push(createQueryUrl(cluster, query_id));
    };
}

export function resetQueryTracker(): ThunkAction<any, RootState, any, never> {
    return (dispatch, getState) => {
        const state = getState();
        const cluster = selectCluster(state);
        const history = getAppBrowserHistory();
        history.push(createQueryUrl(cluster, ''));

        dispatch(createEmptyQuery());
    };
}

export function setQueryACO({
    aco,
    query_id,
}: {
    aco: string[];
    query_id: string;
}): ThunkAction<Promise<unknown>, RootState, any, AnyAction> {
    return (dispatch, getState) => {
        const isMultipleAco = selectIsMultipleAco(getState());
        return wrapApiPromiseByToaster(dispatch(updateACOQuery({query_id, aco})), {
            toasterName: 'update_aco_query',
            skipSuccessToast: true,
            errorTitle: 'Failed to update query ACO',
        }).then(() => {
            dispatch({
                type: UPDATE_ACO_QUERY,
                data: isMultipleAco
                    ? {access_control_objects: aco}
                    : {access_control_object: aco[0]},
            });
        });
    };
}

export function setDraftQueryACO({
    aco,
}: {
    aco: string[];
}): ThunkAction<Promise<unknown>, RootState, any, AnyAction> {
    return (dispatch, getState) => {
        const isMultipleAco = selectIsMultipleAco(getState());
        return dispatch(addACOToLastSelected(aco)).then(() =>
            dispatch(
                updateQueryDraft(
                    isMultipleAco ? {access_control_objects: aco} : {access_control_object: aco[0]},
                ),
            ),
        );
    };
}

export const toggleShareQuery =
    (): ThunkAction<unknown, RootState, any, AnyAction> => async (dispatch, getState) => {
        const state = getState();
        const query = selectQuery(state);
        if (!query) return;

        const defaultQueryACO = selectDefaultQueryACO(state);
        let aco = query.access_control_objects || [defaultQueryACO];

        if (aco.includes(SHARED_QUERY_ACO)) {
            aco = aco.filter((i) => i !== SHARED_QUERY_ACO);
            if (!aco.length) aco = [defaultQueryACO];
        } else {
            aco = [...aco, SHARED_QUERY_ACO];
        }

        await dispatch(updateACOQuery({aco, query_id: query.id}));
        dispatch({
            type: UPDATE_ACO_QUERY,
            data: {access_control_objects: aco},
        });
        dispatch(requestQueriesList(true));
    };
