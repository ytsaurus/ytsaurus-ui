import React from 'react';
import block from 'bem-cn-lite';
import {createHistoryFilter} from '@gravity-ui/querieskit/components/HistoryFilter';
import {QueriesHistory} from '@gravity-ui/querieskit/modules/QueriesHistory';
import {type QueryListLinkRenderer} from '@gravity-ui/querieskit';
import {Button, Flex} from '@gravity-ui/uikit';

import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {
    selectHasCustomHistoryFilters,
    selectQueriesFilters,
} from '../../../../store/selectors/query-tracker/queriesList';
import {selectQuery} from '../../../../store/selectors/query-tracker/query';
import {applyFilter} from '../../../../store/actions/query-tracker/queriesList';
import {HistoryFilterForm} from '../../QueriesList/QueriesListFilter/HistoryFilterForm/HistoryFilterForm';
import {
    DefaultQueriesListFilter,
    type QueriesListFilter,
    QueriesListMode,
} from '../../../../types/query-tracker/queryList';
import {type HistoryItem} from './adapters';
import {useHistoryVisibleFields} from './useHistoryVisibleFields';
import {useHistoryList} from './useHistoryList';
import {useHistorySearch} from './useHistorySearch';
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
};

const b = block('yt-querieskit-history-tab');

const renderLink: QueryListLinkRenderer = ({href = '', ...props}) => (
    <RoutedLink {...props} href={href} disablePreserveLocation />
);

export function HistoryTab() {
    const dispatch = useDispatch();
    const selectedId = useSelector(selectQuery)?.id;
    const filter = useSelector(selectQueriesFilters);
    const customFilterChanged = useSelector(selectHasCustomHistoryFilters);
    const visibleFields = useHistoryVisibleFields();
    const {items, loading, error, onRetry, hasMore, onLoadMore} = useHistoryList(filter.filter);
    const search = useHistorySearch(filter.filter ?? '');
    const {editing, getRowActions} = useHistoryEditing();

    return (
        <Flex direction="column" className={b()}>
            <QueriesHistory<HistoryItem>
                className={b('list')}
                title={tabsI18n('tab_history')}
                filter={createHistoryFilter({
                    initialValues: defaultHistoryFilters,
                    values: {
                        user: filter.user,
                        engine: filter.engine,
                        from: filter.from,
                        to: filter.to,
                        state: filter.state,
                    },
                    isChanged: customFilterChanged || Boolean(filter.engine),
                    renderFields: ({value, onChange}) => (
                        <HistoryFilterForm
                            value={value}
                            onChange={(patch) => onChange({...value, ...patch})}
                            includeQuickFilters
                        />
                    ),
                    onApply: (values) => dispatch(applyFilter(values)),
                    onReset: () => dispatch(applyFilter(defaultHistoryFilters)),
                })}
                search={search}
                items={items}
                selectedRowId={selectedId}
                visibleFields={visibleFields}
                loading={loading}
                error={
                    error ? (
                        <Flex direction="column" gap={2}>
                            <YTErrorBlock
                                error={error}
                                header={i18n('alert_load-error')}
                                view="compact"
                            />
                            <Button onClick={onRetry} loading={loading}>
                                {i18n('action_retry')}
                            </Button>
                        </Flex>
                    ) : undefined
                }
                hasMore={hasMore}
                onLoadMore={onLoadMore}
                renderLink={renderLink}
                getRowActions={getRowActions}
                editing={editing}
            />
        </Flex>
    );
}
