import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import {Route, Switch} from 'react-router';
import FlexSplitPane from '../../../components/FlexSplitPane/FlexSplitPane';
import {QueriesPooling} from '../hooks/QueriesPooling/context';
import {isEngine} from '../../../types/query-tracker/api';
import {QueryEngine} from '../../../../shared/constants/engines';
import {
    createEmptyQuery,
    createQueryFromTablePath,
    goToQuery,
    loadQuery,
} from '../../../store/actions/query-tracker/query';
import {usePreventUnload} from '../../../hooks/use-prevent-unload';
import {useQueriesListSidebarToggle} from '../hooks/QueriesList';
import {
    selectIsQueryTextDirty,
    selectQueryGetParams,
} from '../../../store/selectors/query-tracker/query';
import {LazyQueriesList} from '../QueriesList/lazy';
import {useQueryACO} from '../QueryACO/useQueryACO';
import cn from 'bem-cn-lite';

import './QueryTracker.scss';
import {QueryTabWorkspace} from './QueryTabWorkspace';
import {QueryEditorSplit} from './QueryEditorSplit';
import {selectFileEditor} from '../../../store/selectors/query-tracker/queryFilesForm';
import {selectNavigationCluster} from '../../../store/selectors/query-tracker/queryNavigation';
import {setSettingByKey} from '../../../store/actions/settings';
import {CellPreviewModal} from '../../../containers/CellPreviewModal/CellPreviewModal';
import {SET_QUERY_PARAMS} from '../../../store/reducers/query-tracker/query-tracker-contants';
import {RedirectConfirmModal} from '../../../components/RedirectConfirmModal';
import {
    selectLastUserChoiceQueryEngine,
    selectSettingsQueryTrackerNewQueriesView,
} from '../../../store/selectors/settings/settings-queries';
import i18n from './i18n';

const b = cn('query-tracker-page');

type Props = {
    match: {
        path: string;
        params: {
            queryId?: string;
        };
    };
    location: {
        search: string;
    };
};

const initialSizes = [20, 80];
const legacyMinPaneWidth = 380;
const minPaneWidth = 240;
const maxPaneWidth = 480;

function QueryPageDraft() {
    const dispatch = useDispatch();
    const routeParams = useSelector(selectQueryGetParams);
    const cluster = useSelector(selectNavigationCluster);
    const favoriteEngine = useSelector(selectLastUserChoiceQueryEngine) ?? QueryEngine.YQL;

    useEffect(() => {
        const engine =
            routeParams.engine && isEngine(routeParams.engine)
                ? (routeParams.engine as QueryEngine)
                : favoriteEngine;
        if (routeParams.cluster && routeParams.path) {
            if (routeParams.useDraft) {
                dispatch({
                    type: SET_QUERY_PARAMS,
                    data: {
                        params: {
                            ...routeParams,
                            useDraft: undefined,
                        },
                    },
                });
            }
            dispatch(
                createQueryFromTablePath(engine, routeParams.cluster, routeParams.path, {
                    useDraft: true,
                }),
            );
        } else {
            dispatch(createEmptyQuery());
        }
        if (cluster) {
            dispatch(
                setSettingByKey('global::queryTracker::queriesListSidebarVisibilityMode', true),
            );
        }
    }, [dispatch]);
    return null;
}

function QueryPage(props: Props) {
    const dispatch = useDispatch();

    useEffect(() => {
        dispatch({
            type: SET_QUERY_PARAMS,
            data: {
                params: {},
            },
        });
        if (props.match.params.queryId) {
            dispatch(loadQuery(props.match.params.queryId));
        } else {
            dispatch(createEmptyQuery());
        }
    }, [dispatch, props.match.params.queryId]);
    return null;
}

export default function QueryTracker({match}: Props) {
    const {isQueriesListSidebarVisible, toggleQueriesListSideBarToggle} =
        useQueriesListSidebarToggle();
    const isQueryStateDirty = useSelector(selectIsQueryTextDirty);
    const useNewView = useSelector(selectSettingsQueryTrackerNewQueriesView);
    const fileEditor = useSelector(selectFileEditor);
    usePreventUnload({shouldListen: isQueryStateDirty});
    const [sizes, setSize] = useState(initialSizes);
    const getSize = useMemo(() => {
        return () => sizes;
    }, [sizes]);
    const dispatch = useDispatch();
    const {loadQueryTrackerInfo} = useQueryACO();

    const goToCreatedQuery = useCallback(
        (queryId: string) => {
            dispatch(goToQuery(queryId));
            return true;
        },
        [dispatch],
    );

    useEffect(() => {
        const search = new URLSearchParams(window.location.search);
        if (search.get('listMode') && !isQueriesListSidebarVisible) {
            toggleQueriesListSideBarToggle();
        }
        loadQueryTrackerInfo();
    }, []);

    const editor = (
        <QueryEditorSplit
            showToolbar={useNewView}
            fileEditorFullWidth={fileEditor.isFullWidth}
            fileEditorVisible={fileEditor.isOpen}
            onStartQuery={goToCreatedQuery}
        />
    );

    return (
        <>
            <Switch>
                <Route exact path={match.path} component={QueryPageDraft} />
                <Route path={`${match.path}/:queryId`} component={QueryPage} />
            </Switch>
            <QueriesPooling>
                <FlexSplitPane
                    className={b('container')}
                    direction={FlexSplitPane.HORIZONTAL}
                    onResizeEnd={setSize}
                    minSize={useNewView ? minPaneWidth : legacyMinPaneWidth}
                    firstPaneMaxSize={useNewView ? maxPaneWidth : undefined}
                    getInitialSizes={getSize}
                >
                    <>{isQueriesListSidebarVisible && <LazyQueriesList />}</>
                    {useNewView ? <QueryTabWorkspace>{editor}</QueryTabWorkspace> : editor}
                </FlexSplitPane>
            </QueriesPooling>
            <CellPreviewModal />
            {isQueryStateDirty && (
                <RedirectConfirmModal
                    title={i18n('title_unsaved-changes')}
                    message={i18n('confirm_unsaved-changes')}
                />
            )}
        </>
    );
}
