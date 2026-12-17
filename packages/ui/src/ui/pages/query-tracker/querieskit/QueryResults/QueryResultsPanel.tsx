import React, {type ReactNode} from 'react';
import {QueryExecutionPanel} from '@gravity-ui/querieskit/widgets/QueryExecutionPanel';

import format from '../../../../common/hammer/format';
import type {
    QueryResultTab,
    QueryTab,
} from '../../../../store/reducers/query-tracker/queryTabsSlice';
import type {QueryItem} from '../../../../types/query-tracker/api';
import type {ResultMode} from '../../QueryEditor/QueryEditor';

type Props = {
    query: QueryItem;
    className: string;
    tabs: QueryTab[];
    activeTabId: QueryResultTab | undefined;
    onTabChange: (tabId: string) => void;
    renderTabContent: (tabId: QueryResultTab, active: boolean) => ReactNode;
    statusContent: ReactNode;
    resultViewMode: ResultMode;
    setResultViewMode: React.Dispatch<React.SetStateAction<ResultMode>>;
};

export const QueryResultsPanel = ({
    query,
    className,
    tabs,
    activeTabId,
    onTabChange,
    renderTabContent,
    statusContent,
    resultViewMode,
    setResultViewMode,
}: Props) => {
    return (
        <QueryExecutionPanel
            className={className}
            loading={tabs.length === 0}
            tabs={tabs.map(({id, title}) => ({
                id,
                title,
                type: 'custom',
                padding: id === 'progress' || id.startsWith('result/') ? 'none' : 'default',
                renderContent: ({active}) => renderTabContent(id, active),
            }))}
            activeTab={activeTabId ?? ''}
            onActiveTabChange={onTabChange}
            execution={{
                startedAt: format['DateTime'](query.start_time, {format: 'short'}),
                author: query.user,
            }}
            statusContent={statusContent}
            expanded={resultViewMode === 'full'}
            collapsed={resultViewMode === 'minimized'}
            onCollapsedChange={(collapsed) => setResultViewMode(collapsed ? 'minimized' : 'split')}
            onExpandedChange={(expanded) => {
                // Collapsing a full panel also reports expanded=false.
                setResultViewMode((mode) => {
                    if (expanded) {
                        return 'full';
                    }

                    return mode === 'full' ? 'split' : mode;
                });
            }}
        />
    );
};
