import React from 'react';
import {
    CheckboxGroupField,
    type CheckboxGroupItem,
} from '@gravity-ui/querieskit/components/CheckboxGroupField';
import {Flex, Select, Switch, Text} from '@gravity-ui/uikit';

import {QueryEngine, QueryEnginesNames} from '../../../../../shared/constants/engines';
import {useSelector} from '../../../../store/redux-hooks';
import {selectCurrentUserName} from '../../../../store/selectors/global';
import {QueryStatus} from '../../../../types/query-tracker';
import {
    QueriesListAuthorFilter,
    type QueriesListFilter,
} from '../../../../types/query-tracker/queryList';
import {QueryDateFilter} from '../../QueriesList/QueriesListFilter/QueryDateFilter';
import {QueryUserFilter} from '../../QueriesList/QueriesListFilter/QueryUserFilter';
import i18n from './i18n';

function FilterChoices<T extends string>({
    title,
    choices,
    value,
    onChange,
}: {
    title: string;
    choices: CheckboxGroupItem<T>[];
    value?: T[];
    onChange: (value: T[] | undefined) => void;
}) {
    // The YT filter uses undefined for all values and [] for none.
    return (
        <CheckboxGroupField
            title={title}
            items={choices}
            value={value ?? choices.map(({id}) => id)}
            onChange={(next) => onChange(next.length === choices.length ? undefined : next)}
            showSelectAll
            wrap
        />
    );
}

export function HistoryFilters({
    value,
    onChange,
}: {
    value: QueriesListFilter;
    onChange: (patch: QueriesListFilter) => void;
}) {
    const login = useSelector(selectCurrentUserName);
    const mine = value.user === QueriesListAuthorFilter.My || value.user === login;
    const types = Object.values(QueryEngine).map((id) => ({id, title: QueryEnginesNames[id]}));
    const states = [
        {id: QueryStatus.ABORTED, title: i18n('filter_aborted')},
        {id: QueryStatus.ABORTING, title: i18n('filter_aborting')},
        {id: QueryStatus.COMPLETED, title: i18n('filter_completed')},
        {id: QueryStatus.FAILED, title: i18n('filter_failed')},
        {id: QueryStatus.DRAFT, title: i18n('filter_idle')},
        {id: QueryStatus.PENDING, title: i18n('filter_pending')},
        {id: QueryStatus.RUNNING, title: i18n('filter_running')},
        {id: QueryStatus.COMPLETING, title: i18n('filter_completing')},
        {id: QueryStatus.FAILING, title: i18n('filter_failing')},
    ];
    const modes: CheckboxGroupItem<NonNullable<QueriesListFilter['executionModes']>[number]>[] = [
        {id: 'validate', title: i18n('filter_validate')},
        {id: 'optimize', title: i18n('filter_explain')},
        {id: 'run', title: i18n('filter_run')},
    ];

    return (
        <Flex direction="column" gap={4}>
            <Switch
                size="m"
                checked={mine}
                onUpdate={(checked) =>
                    onChange({
                        user: checked ? QueriesListAuthorFilter.My : QueriesListAuthorFilter.All,
                    })
                }
            >
                {i18n('filter_only-my')}
            </Switch>
            <Flex direction="column" gap={1}>
                <Text variant="body-1">{i18n('filter_owner')}</Text>
                <QueryUserFilter
                    value={value.user}
                    onUpdate={(user) =>
                        onChange({user: user === login ? QueriesListAuthorFilter.My : user})
                    }
                />
            </Flex>
            <Flex direction="column" gap={1}>
                <Text variant="body-1">{i18n('filter_executed')}</Text>
                <QueryDateFilter value={value} onChange={onChange} drawer />
            </Flex>
            <FilterChoices
                title={i18n('filter_mode')}
                value={value.executionModes}
                choices={modes}
                onChange={(executionModes) => onChange({executionModes})}
            />
            <Flex direction="column" gap={1}>
                <Text variant="body-1">{i18n('filter_status')}</Text>
                <Select
                    aria-label={i18n('filter_status')}
                    width="max"
                    multiple
                    filterable
                    placeholder={i18n('filter_all')}
                    value={value.states ?? []}
                    options={states.map(({id, title}) => ({value: id, content: title}))}
                    onUpdate={(selected) =>
                        onChange({
                            states: selected.length
                                ? states.filter(({id}) => selected.includes(id)).map(({id}) => id)
                                : undefined,
                        })
                    }
                />
            </Flex>
            <FilterChoices
                title={i18n('filter_type')}
                value={value.engines}
                choices={types}
                onChange={(engines) => onChange({engines})}
            />
        </Flex>
    );
}
