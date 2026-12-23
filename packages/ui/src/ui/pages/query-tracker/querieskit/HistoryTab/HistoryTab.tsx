import React from 'react';
import block from 'bem-cn-lite';
import {createHistoryFilter} from '@gravity-ui/querieskit/components/HistoryFilter';
import {
    QueriesHistory,
    useQueryComparisonSelection,
} from '@gravity-ui/querieskit/modules/QueriesHistory';
import {type QueryListLinkRenderer} from '@gravity-ui/querieskit';
import {Button, Flex} from '@gravity-ui/uikit';

import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {
    selectHasCustomHistoryFilters,
    selectQueriesFilters,
} from '../../../../store/selectors/query-tracker/queriesList';
import {selectQuery} from '../../../../store/selectors/query-tracker/query';
import {applyFilter} from '../../../../store/actions/query-tracker/queriesList';
import {HistoryFilters} from './HistoryFilters';
import {
    DefaultQueriesListFilter,
    type QueriesListFilter,
    QueriesListMode,
} from '../../../../types/query-tracker/queryList';
import {type HistoryItem} from './adapters';
import {useHistoryVisibleFields} from './useHistoryVisibleFields';
import {useHistoryList} from './useHistoryList';
import {useHistorySearch} from './useHistorySearch';
import {
    EDITOR_TAB_ID,
    openComparison,
    selectWorkspaceTab,
} from '../../../../store/reducers/query-tracker/queryWorkspaceSlice';
import {useHistoryEditing} from './useHistoryEditing';
import {RoutedLink} from '../../../../containers/RoutedLink/RoutedLink';
import tabsI18n from '../../QueriesList/i18n';
import {YTErrorBlock} from '../../../../containers/Block/Block';
import i18n from './i18n';

import './HistoryTab.scss';

const defaultHistoryFilters: QueriesListFilter = {
    ...DefaultQueriesListFilter[QueriesListMode.History],
    engine: undefined,
    from: undefined,
    to: undefined,
    state: undefined,
    states: undefined,
    engines: undefined,
    executionModes: undefined,
};

const b = block('yt-querieskit-history-tab');

export function HistoryTab() {
    const dispatch = useDispatch();
    const selectedId = useSelector(selectQuery)?.id;
    const filter = useSelector(selectQueriesFilters);
    const customFilterChanged = useSelector(selectHasCustomHistoryFilters);
    const visibleFields = useHistoryVisibleFields();
    const {items, loading, error, onRetry, hasMore, isPaused, onLoadMore} = useHistoryList();
    const search = useHistorySearch(filter.filter ?? '');
    const {editing, getRowActions} = useHistoryEditing();

    const {comparison, getComparisonActions} = useQueryComparisonSelection<HistoryItem>({
        items,
        onCompare: ({original, modified}) => {
            dispatch(
                openComparison({
                    baseline: {id: String(original.id), title: original.title},
                    competitor: {id: String(modified.id), title: modified.title},
                }),
            );
        },
    });
    const isFullTextSearch = Boolean(
        search.fullSearchAvailable !== false && search.fullSearch && search.value?.trim(),
    );

    const renderLink: QueryListLinkRenderer = ({href = '', onClick, ...props}) => (
        <RoutedLink
            {...props}
            href={href}
            disablePreserveLocation
            onClick={(event) => {
                onClick?.(event);
                if (
                    event.defaultPrevented ||
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey
                ) {
                    return;
                }
                // A link to the current query does not change the route's pathname.
                if (event.currentTarget.pathname === window.location.pathname) {
                    dispatch(selectWorkspaceTab(EDITOR_TAB_ID));
                }
            }}
        />
    );

    let listMessage;
    if (error) {
        listMessage = (
            <Flex direction="column" gap={2}>
                <YTErrorBlock error={error} header={i18n('alert_load-error')} view="compact" />
                <Button onClick={onRetry} loading={loading}>
                    {i18n('action_retry')}
                </Button>
            </Flex>
        );
    } else if (isPaused) {
        // QueriesHistory uses this slot for both empty and partially loaded lists.
        listMessage = <Button onClick={onLoadMore}>{i18n('action_search-older')}</Button>;
    }

    return (
        <Flex direction="column" className={b()} qa="query-history">
            <QueriesHistory<HistoryItem>
                className={b('list')}
                rowMinWidth={320}
                title={tabsI18n('tab_history')}
                filter={createHistoryFilter({
                    popupWidth: 'min(640px, calc(100vw - 24px))',
                    popupClassName: b('filter'),
                    initialValues: defaultHistoryFilters,
                    values: {
                        user: filter.user,
                        engine: filter.engine,
                        from: filter.from,
                        to: filter.to,
                        state: filter.state,
                        states: filter.states ?? (filter.state ? [filter.state] : undefined),
                        engines: filter.engines ?? (filter.engine ? [filter.engine] : undefined),
                        executionModes: filter.executionModes,
                    },
                    isChanged:
                        customFilterChanged ||
                        Boolean(
                            filter.engine ||
                            filter.states ||
                            filter.engines ||
                            filter.executionModes,
                        ),
                    renderFields: ({value, onChange}) => (
                        <HistoryFilters
                            value={value}
                            onChange={(patch) => onChange({...value, ...patch})}
                        />
                    ),
                    onApply: ({states, engines, ...values}) => {
                        // Keep single selections in the fields shared with the legacy UI and API.
                        dispatch(
                            applyFilter({
                                ...values,
                                engine: engines?.length === 1 ? engines[0] : undefined,
                                state: states?.length === 1 ? states[0] : undefined,
                                engines: engines?.length === 1 ? undefined : engines,
                                states: states?.length === 1 ? undefined : states,
                            }),
                        );
                    },
                    onReset: () => dispatch(applyFilter(defaultHistoryFilters)),
                })}
                search={search}
                items={items}
                selectedRowId={comparison.enabled ? undefined : selectedId}
                visibleFields={visibleFields}
                loading={loading}
                error={listMessage}
                hasMore={hasMore}
                onLoadMore={onLoadMore}
                renderLink={renderLink}
                comparison={comparison}
                getRowActions={(item) => [
                    ...(isFullTextSearch ? [] : (getRowActions?.(item) ?? [])),
                    ...getComparisonActions(item),
                ]}
                editing={editing}
            />
        </Flex>
    );
}
