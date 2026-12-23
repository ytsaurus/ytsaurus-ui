import React, {type PropsWithChildren, useEffect, useId} from 'react';
import {useLocation} from 'react-router';
import cn from 'bem-cn-lite';
import {Flex} from '@gravity-ui/uikit';
import {type QueryTabItem, QueryTabs} from '@gravity-ui/querieskit/modules/QueryTabs';

import withLazyLoading from '../../../hocs/withLazyLoading';
import {
    EDITOR_TAB_ID,
    changeComparison,
    closeComparison,
    resetQueryWorkspace,
    selectWorkspaceTab,
} from '../../../store/reducers/query-tracker/queryWorkspaceSlice';
import {selectQueryWorkspace} from '../../../store/selectors/query-tracker/queryWorkspace';
import {YT} from '../../../config/yt-config';
import {ChatToggleButton} from '../../../containers/AiChat/ChatToggleButton';
import {selectAiChatConfigured} from '../../../store/selectors/ai/chat';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import {resetQueryTracker} from '../../../store/actions/query-tracker/query';
import {
    selectCurrentQuery,
    selectIsQueryTextDirty,
    selectQueryDraft,
} from '../../../store/selectors/query-tracker/query';
import {QueryStatus} from '../../../types/query-tracker';
import {QueriesListSidebarToggleButton} from '../QueriesListSidebarToggleButton/QueriesListSidebarToggleButton';
import {NewQueryPromt} from '../NewQueryButton/NewQueryButton';
import {useNewQueryPrompt} from '../NewQueryButton/useNewQueryPrompt';
import {QUERY_STATUS_MAP} from '../querieskit/queryStatus';
import i18n from '../QueryTrackerTopRow/i18n';

import './QueryTabWorkspace.scss';

const block = cn('query-tab-workspace');
const QueryComparisonTabLazy = withLazyLoading(
    React.lazy(() =>
        import(
            /* webpackChunkName: "query-comparison-tab" */ '../querieskit/QueryComparisonTab/QueryComparisonTab'
        ).then(({QueryComparisonTab}) => ({default: QueryComparisonTab})),
    ),
);

export const QueryTabWorkspace = ({children}: PropsWithChildren) => {
    const dispatch = useDispatch();
    const panelId = useId();
    const showChat = useSelector(selectAiChatConfigured) && !YT.isLocalCluster;
    const title =
        useSelector((state) => selectQueryDraft(state).annotations?.title) || i18n('field_no-name');
    const status = useSelector((state) => selectCurrentQuery(state)?.state);
    const isModified = useSelector(selectIsQueryTextDirty);
    const {activeTabId, comparisons} = useSelector(selectQueryWorkspace);
    const {pathname} = useLocation();

    // Only switch back after navigation succeeds.
    useEffect(() => {
        dispatch(selectWorkspaceTab(EDITOR_TAB_ID));
    }, [dispatch, pathname]);

    useEffect(() => {
        return () => {
            dispatch(resetQueryWorkspace());
        };
    }, [dispatch]);

    const {requestNewQuery, promptProps} = useNewQueryPrompt(() => {
        dispatch(selectWorkspaceTab(EDITOR_TAB_ID));
        dispatch(resetQueryTracker());
    });

    const activeComparison = comparisons.find(({id}) => id === activeTabId);
    const comparisonTabs = comparisons.map<QueryTabItem>(({id, baseline, competitor}) => ({
        type: 'comparison',
        id,
        panelId: id === activeTabId ? id : undefined,
        leftTitle: baseline.title || i18n('field_no-name'),
        rightTitle: competitor.title || i18n('field_no-name'),
    }));

    return (
        <Flex direction="column" grow={1} className={block()}>
            <QueryTabs
                startActions={
                    <QueriesListSidebarToggleButton
                        size="m"
                        view="flat-secondary"
                        highlightWhenOpen
                    />
                }
                actions={showChat ? <ChatToggleButton compact /> : null}
                items={[
                    {
                        type: 'query',
                        id: EDITOR_TAB_ID,
                        closable: false,
                        panelId,
                        title,
                        status: QUERY_STATUS_MAP[status ?? QueryStatus.DRAFT],
                        isModified,
                    },
                    ...comparisonTabs,
                ]}
                activeTab={activeTabId}
                onAddTab={requestNewQuery}
                onCloseTab={(id) => dispatch(closeComparison(id))}
                onActiveTabChange={(id) => dispatch(selectWorkspaceTab(id))}
            />
            <Flex
                id={panelId}
                role="tabpanel"
                aria-label={title}
                className={block('panel', {hidden: Boolean(activeComparison)})}
                grow={1}
            >
                {children}
            </Flex>
            {activeComparison && (
                <Flex
                    id={activeComparison.id}
                    role="tabpanel"
                    aria-label={`${activeComparison.baseline.title || i18n('field_no-name')} ⇄ ${activeComparison.competitor.title || i18n('field_no-name')}`}
                    direction="column"
                    className={block('panel')}
                    grow={1}
                >
                    <QueryComparisonTabLazy
                        key={activeComparison.id}
                        tab={activeComparison}
                        onChange={(tab) => dispatch(changeComparison(tab))}
                    />
                </Flex>
            )}
            <NewQueryPromt {...promptProps} />
        </Flex>
    );
};
