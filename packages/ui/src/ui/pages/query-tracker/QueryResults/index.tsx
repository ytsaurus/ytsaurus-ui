import React, {type ReactNode, memo, useCallback, useState} from 'react';
import block from 'bem-cn-lite';
import {type QueryItem, isSingleProgress} from '../../../types/query-tracker/api';
import {Tab, TabList, TabPanel, TabProvider} from '@gravity-ui/uikit';
import {QueryMetaInfo} from './QueryMetaRow';
import QueryMetaTable from '../QueryMetaTable';
import {QueryResultActions} from './QueryResultActions';
import {parseResultTabIndex} from './helpers/parseResultTabIndex';
import {YQLStatisticsTable} from '../QueryResultsView/YQLStatistics';
import NotRenderUntilFirstVisible from '../NotRenderUntilFirstVisible/NotRenderUntilFirstVisible';
import {PlanActions, type PlanView} from '../Plan/PlanActions';
import {QueryResultContainer} from './QueryResultContainer';
import {QueryChartTab} from './QueryChartTab';
import {ChartsTabLazy} from '../querieskit/QueryResults/ChartsTab/lazy';
import {extractOperationIdToCluster} from './helpers/extractOperationIdToCluster';
import {
    type QueryResultTab,
    setActiveTab,
    setUserChangeTab,
} from '../../../store/reducers/query-tracker/queryTabsSlice';

import {selectSettingsQueryTrackerNewQueriesView} from '../../../store/selectors/settings/settings-queries';
import {ErrorTab} from '../querieskit/QueryResults/ErrorTab/ErrorTab';
import {StatisticsTab} from '../querieskit/QueryResults/StatisticsTab/StatisticsTab';
import {MetaTab} from '../querieskit/QueryResults/MetaTab/MetaTab';
import {ProgressTab} from '../querieskit/QueryResults/ProgressTab/ProgressTab';

import './index.scss';
import {ErrorTree} from './ErrorTree';
import {QueryProgress} from './QueryResultActions/QueryProgress';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import {
    selectActiveQueryResultTab,
    selectActiveResultParams,
    selectQueryResultTabs,
} from '../../../store/selectors/query-tracker/queryTabs';
import Plan from '../Plan/Plan';
import {preparePlanNode} from '../Plan/services/preparePlanNode';
import {type ProcessedNode} from '../Plan/utils';
const b = block('query-results');

const QueriesKitTabContent = {
    error: ErrorTab,
    statistic: StatisticsTab,
    meta: MetaTab,
    progress: ProgressTab,
} satisfies Partial<
    Record<
        QueryResultTab,
        typeof QueryMetaTable | typeof YQLStatisticsTable | typeof ProgressTab | typeof ErrorTab
    >
>;

type Props = {
    query: QueryItem;
    className: string;
    toolbar: ReactNode;
    minimized: boolean;
};

export const QueryResults = memo<Props>(function QueryResults({
    query,
    className,
    toolbar,
    minimized = false,
}) {
    const dispatch = useDispatch();
    const useNewView = useSelector(selectSettingsQueryTrackerNewQueriesView);
    const tabs = useSelector(selectQueryResultTabs);
    const activeTabId = useSelector(selectActiveQueryResultTab);
    const activeResultParams = useSelector(selectActiveResultParams);

    const [planView, setPlanView] = useState<PlanView>('graph');

    const operationIdToCluster = React.useMemo(() => {
        return extractOperationIdToCluster(
            isSingleProgress(query?.progress) ? query?.progress?.yql_statistics : undefined,
        );
    }, [query?.progress]);

    const handlePrepareNode = useCallback(
        (node: ProcessedNode) => preparePlanNode(node, operationIdToCluster),
        [operationIdToCluster],
    );

    if (!query) return null;

    const resultIndex = activeResultParams?.resultIndex;

    const onTabChange = (id: string) => {
        dispatch(setUserChangeTab(true));
        dispatch(setActiveTab(id as QueryResultTab));
    };

    const getTabContent = (tabId: QueryResultTab) => {
        if (tabId?.includes('result')) {
            return (
                <NotRenderUntilFirstVisible className={b('result-wrap')}>
                    <QueryResultContainer query={query} activeResultParams={activeResultParams} />
                </NotRenderUntilFirstVisible>
            );
        }
        if (tabId?.includes('chart-tab')) {
            return (
                <NotRenderUntilFirstVisible className={b('result-wrap')}>
                    {useNewView ? (
                        <ChartsTabLazy
                            key={`${query.id}/${tabId}`}
                            query={query}
                            resultIndex={parseResultTabIndex(tabId) || 0}
                            active={!minimized && activeTabId === tabId}
                        />
                    ) : (
                        <QueryChartTab
                            query={query}
                            resultIndex={parseResultTabIndex(tabId) || 0}
                        />
                    )}
                </NotRenderUntilFirstVisible>
            );
        }
        if (tabId === 'error') {
            return (
                <ErrorTree
                    key={useNewView ? query.id : undefined}
                    rootError={query.error}
                    TreeContent={useNewView ? QueriesKitTabContent[tabId] : undefined}
                />
            );
        }
        if (tabId === 'meta') {
            const MetaContent = useNewView
                ? (QueriesKitTabContent[tabId] ?? QueryMetaTable)
                : QueryMetaTable;
            return <MetaContent query={query} />;
        }
        if (tabId === 'statistic') {
            const StatisticsContent = useNewView
                ? (QueriesKitTabContent[tabId] ?? YQLStatisticsTable)
                : YQLStatisticsTable;
            return (
                <NotRenderUntilFirstVisible>
                    <StatisticsContent />
                </NotRenderUntilFirstVisible>
            );
        }
        if (tabId === 'progress') {
            const ProgressContent = useNewView ? (QueriesKitTabContent[tabId] ?? Plan) : Plan;
            return (
                <ProgressContent
                    onViewChange={setPlanView}
                    planView={planView}
                    isActive={!useNewView || (activeTabId === 'progress' && !minimized)}
                    prepareNode={handlePrepareNode}
                    operationIdToCluster={operationIdToCluster}
                />
            );
        }
        return null;
    };

    return (
        <div className={b(null, className)}>
            <div className={b('meta')}>
                <QueryMetaInfo className={b('meta-info')} query={query} />
                <div className={b('toolbar')}>{toolbar}</div>
            </div>
            <QueryProgress query={query} />
            <NotRenderUntilFirstVisible className={b('result', {minimized})} hide={minimized}>
                <TabProvider value={activeTabId || ''} onUpdate={onTabChange}>
                    <div className={b('header')}>
                        <TabList className={b('tabs')}>
                            {tabs.map((tab) => (
                                <Tab key={tab.id} value={tab.id}>
                                    {tab.title}
                                </Tab>
                            ))}
                        </TabList>
                        {activeTabId?.includes('result') && Number.isInteger(resultIndex) && (
                            <div className={b('tab_actions')}>
                                <QueryResultActions query={query} resultIndex={resultIndex ?? 0} />
                            </div>
                        )}
                        {activeTabId === 'progress' && !useNewView && (
                            <PlanActions value={planView} onUpdate={setPlanView} />
                        )}
                    </div>
                    <div className={b('content')}>
                        {tabs.map((tab) => (
                            <TabPanel key={tab.id} value={tab.id} className={b('tab-panel')}>
                                {getTabContent(tab.id)}
                            </TabPanel>
                        ))}
                    </div>
                </TabProvider>
            </NotRenderUntilFirstVisible>
            <div></div>
        </div>
    );
});
