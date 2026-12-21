import React, {useEffect, useRef} from 'react';
import block from 'bem-cn-lite';
import {Tab, TabList, TabPanel, TabProvider} from '@gravity-ui/uikit';
import {QueriesSidebar} from '@gravity-ui/querieskit/widgets/QueriesSidebar';
import {QueriesHistoryList} from './QueriesHistoryList';

import {
    selectQueriesFilters,
    selectQueriesListMode,
    selectQueriesListTabs,
} from '../../../store/selectors/query-tracker/queriesList';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import {DefaultQueriesListFilter, QueriesListMode} from '../../../types/query-tracker/queryList';
import {
    applyFilter,
    applyListMode,
    resetQueryList,
} from '../../../store/actions/query-tracker/queriesList';

import './index.scss';
import {QueriesTutorialList} from './QueriesTutorialList';
import {QueriesHistoryListFilter} from './QueriesListFilter';
import {Vcs} from '../Vcs';
import {Navigation} from '../Navigation';
import {setFilter} from '../../../store/reducers/query-tracker/queryListSlice';
import i18n from './i18n';
import {selectSettingsQueryTrackerNewQueriesView} from '../../../store/selectors/settings/settings-queries';
import {TutorialsTab} from '../querieskit/TutorialsTab/TutorialsTab';
import {NavigationTab} from '../querieskit/NavigationTab/NavigationTab';
import {HistoryTab} from '../querieskit/HistoryTab/HistoryTab';
import {VcsTab} from '../querieskit/VcsTab/VcsTab';

const b = block('queries-list');

function getTabName(mode: QueriesListMode): string {
    const TabNames: Record<QueriesListMode, string> = {
        [QueriesListMode.History]: i18n('tab_history'),
        [QueriesListMode.Tutorials]: i18n('tab_tutorials'),
        [QueriesListMode.VCS]: i18n('tab_vcs'),
        [QueriesListMode.Navigation]: i18n('tab_navigation'),
    };

    return TabNames[mode];
}

const TabContent: Record<QueriesListMode, React.ReactNode> = {
    [QueriesListMode.History]: (
        <>
            <QueriesHistoryListFilter className={b('filter')} />
            <QueriesHistoryList />
        </>
    ),
    [QueriesListMode.Tutorials]: (
        <>
            <QueriesHistoryListFilter className={b('filter')} />
            <QueriesTutorialList className={b('list-content')} />
        </>
    ),
    [QueriesListMode.VCS]: <Vcs />,
    [QueriesListMode.Navigation]: <Navigation />,
};

const QueriesKitTabContent: Partial<Record<QueriesListMode, React.ReactNode>> = {
    [QueriesListMode.History]: <HistoryTab />,
    [QueriesListMode.Tutorials]: <TutorialsTab />,
    [QueriesListMode.Navigation]: <NavigationTab />,
    [QueriesListMode.VCS]: <VcsTab />,
};

export function QueriesList() {
    const dispatch = useDispatch();
    const useNewView = useSelector(selectSettingsQueryTrackerNewQueriesView);
    const activeTab = useSelector(selectQueriesListMode);
    const tabsList = useSelector(selectQueriesListTabs);
    const {states, engines, executionModes} = useSelector(selectQueriesFilters);
    const isInitializedRef = useRef(false);

    useEffect(() => {
        if (!isInitializedRef.current) {
            isInitializedRef.current = true;
            dispatch(setFilter(DefaultQueriesListFilter[activeTab]));
            dispatch(resetQueryList());
            return;
        }
        // Keep single selections and search when leaving QueriesKit, but discard its multi-selects.
        if (!useNewView && (states || engines || executionModes)) {
            dispatch(
                applyFilter({states: undefined, engines: undefined, executionModes: undefined}),
            );
        }
    }, [dispatch, activeTab, useNewView, states, engines, executionModes]);

    const handleTabSelect = (tabId: string) => {
        dispatch(applyListMode(tabId as QueriesListMode));
    };

    if (useNewView) {
        return (
            <QueriesSidebar
                className={b()}
                tabLabels="auto"
                tabLabelsBreakpoint={tabsList.length === 4 ? 420 : 320}
                activeTab={activeTab}
                onActiveTabChange={handleTabSelect}
                tabs={tabsList.map((tab) => ({
                    id: tab,
                    type: tab,
                    renderContent: () => QueriesKitTabContent[tab] ?? TabContent[tab],
                }))}
            />
        );
    }

    return (
        <div className={b()}>
            <TabProvider value={activeTab} onUpdate={handleTabSelect}>
                <TabList className={b('tabs')}>
                    {tabsList.map((tab) => (
                        <Tab key={tab} value={tab}>
                            {getTabName(tab)}
                        </Tab>
                    ))}
                </TabList>
                <div className={b('content')}>
                    {tabsList.map((tab) => (
                        <TabPanel key={tab} value={tab}>
                            {TabContent[tab]}
                        </TabPanel>
                    ))}
                </div>
            </TabProvider>
        </div>
    );
}
