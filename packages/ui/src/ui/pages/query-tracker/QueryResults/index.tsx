import React, {type ReactNode, memo, useCallback, useState} from 'react';
import block from 'bem-cn-lite';
import {QueryStatus} from '../../../types/query-tracker';
import {type QueryItem, isSingleProgress} from '../../../types/query-tracker/api';
import {Tab, TabList, TabPanel, TabProvider} from '@gravity-ui/uikit';
import type {ResultMode} from '../QueryEditor/QueryEditor';
import {QueryMetaInfo} from './QueryMetaRow';
import QueryMetaTable from '../QueryMetaTable';
import {QueryResultActions} from './QueryResultActions';
import {parseResultTabIndex} from './helpers/parseResultTabIndex';
import {YQLStatisticsTable} from '../QueryResultsView/YQLStatistics';
import NotRenderUntilFirstVisible from '../NotRenderUntilFirstVisible/NotRenderUntilFirstVisible';
import {PlanActions, type PlanView} from '../Plan/PlanActions';
import {QueryResultContainer} from './QueryResultContainer';
import {QueryChartTab} from './QueryChartTab';
import {QueryResultsPanel} from '../querieskit/QueryResults/QueryResultsPanel';
import {ChartsTabLazy} from '../querieskit/QueryResults/ChartsTab/lazy';
import {extractOperationIdToCluster} from './helpers/extractOperationIdToCluster';
import {
    type QueryResultTab,
    setActiveTab,
    setUserChangeTab,
} from '../../../store/reducers/query-tracker/queryTabsSlice';

import {selectQueryDiagnostics} from '../../../store/selectors/query-tracker/query';
import {selectSettingsQueryTrackerNewQueriesView} from '../../../store/selectors/settings/settings-queries';
import {ErrorTab} from '../querieskit/QueryResults/ErrorTab/ErrorTab';
import {StatisticsTab} from '../querieskit/QueryResults/StatisticsTab/StatisticsTab';
import {MetaTab} from '../querieskit/QueryResults/MetaTab/MetaTab';
import {ProgressTab} from '../querieskit/QueryResults/ProgressTab/ProgressTab';

import './index.scss';
import {ErrorTree} from './ErrorTree';
import {QueryProgress, getQueryProgressItems} from './QueryResultActions/QueryProgress';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import {
    selectActiveQueryResultTab,
    selectQueryResultTabs,
} from '../../../store/selectors/query-tracker/queryTabs';
import Plan from '../Plan/Plan';
import {preparePlanNode} from '../Plan/services/preparePlanNode';
import {type ProcessedNode} from '../Plan/utils';
const b = block('query-results');

type Props = {
    query: QueryItem;
    className: string;
    toolbar: ReactNode;
    layoutControls: ReactNode;
    resultViewMode: ResultMode;
    setResultViewMode: React.Dispatch<React.SetStateAction<ResultMode>>;
};

export const QueryResults = memo<Props>(function QueryResults({
    query,
    className,
    toolbar,
    layoutControls,
    resultViewMode,
    setResultViewMode,
}) {
    const dispatch = useDispatch();
    const useNewView = useSelector(selectSettingsQueryTrackerNewQueriesView);
    const diagnostics = useSelector(selectQueryDiagnostics);
    const tabs = useSelector(selectQueryResultTabs);
    const activeTabId = useSelector(selectActiveQueryResultTab);
    const minimized = resultViewMode === 'minimized';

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

    const resultIndex = activeTabId?.startsWith('result/')
        ? parseResultTabIndex(activeTabId)
        : undefined;

    const onTabChange = (tabId: string) => {
        const tab = tabs.find(({id}) => id === tabId);
        if (tab) {
            dispatch(setUserChangeTab(true));
            dispatch(setActiveTab(tab.id));
        }
    };

    const getTabContent = (tabId: QueryResultTab, active: boolean) => {
        if (tabId?.includes('result')) {
            return (
                <NotRenderUntilFirstVisible className={b('result-wrap')}>
                    <QueryResultContainer
                        query={query}
                        resultIndex={parseResultTabIndex(tabId) ?? 0}
                        active={active}
                    />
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
                            active={active}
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
                    rootError={diagnostics.root}
                    isIssuesTab={query.state !== QueryStatus.FAILED}
                    copyButtonSize={useNewView ? 'm' : 'l'}
                    TreeContent={useNewView ? ErrorTab : undefined}
                />
            );
        }
        if (tabId === 'meta') {
            const MetaContent = useNewView ? MetaTab : QueryMetaTable;
            return <MetaContent query={query} />;
        }
        if (tabId === 'statistic') {
            const StatisticsContent = useNewView ? StatisticsTab : YQLStatisticsTable;
            return (
                <NotRenderUntilFirstVisible>
                    <StatisticsContent />
                </NotRenderUntilFirstVisible>
            );
        }
        if (tabId === 'progress') {
            const ProgressContent = useNewView ? ProgressTab : Plan;
            return (
                <ProgressContent
                    onViewChange={setPlanView}
                    planView={planView}
                    isActive={active}
                    prepareNode={handlePrepareNode}
                    operationIdToCluster={operationIdToCluster}
                />
            );
        }
        return null;
    };

    const progressItems = getQueryProgressItems(query);
    const progress = progressItems.length ? <QueryProgress items={progressItems} /> : null;

    if (useNewView) {
        return (
            <QueryResultsPanel
                key={query.id}
                query={query}
                className={className}
                tabs={tabs}
                activeTabId={activeTabId}
                onTabChange={onTabChange}
                renderTabContent={getTabContent}
                statusContent={progress}
                resultViewMode={resultViewMode}
                setResultViewMode={setResultViewMode}
            />
        );
    }

    let tabActions: ReactNode;
    if (resultIndex !== undefined) {
        tabActions = <QueryResultActions query={query} resultIndex={resultIndex} />;
    } else if (activeTabId === 'progress') {
        tabActions = <PlanActions value={planView} onUpdate={setPlanView} />;
    }

    return (
        <div className={b(null, className)}>
            <div className={b('meta')}>
                <QueryMetaInfo className={b('meta-info')} query={query} />
                <div className={b('toolbar')}>
                    {toolbar}
                    {layoutControls}
                </div>
            </div>
            {progress}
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
                        {tabActions}
                    </div>
                    <div className={b('content')}>
                        {tabs.map((tab) => (
                            <TabPanel key={tab.id} value={tab.id} className={b('tab-panel')}>
                                {getTabContent(tab.id, tab.id === activeTabId)}
                            </TabPanel>
                        ))}
                    </div>
                </TabProvider>
            </NotRenderUntilFirstVisible>
            <div></div>
        </div>
    );
});
