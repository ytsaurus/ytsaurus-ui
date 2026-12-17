import React from 'react';
import {Flex, Text} from '@gravity-ui/uikit';
import {type QueriesListFilter} from '../../../../../types/query-tracker/queryList';
import {QueryDateFilter} from '../QueryDateFilter';
import {QueryUserFilter} from '../QueryUserFilter';
import {QueryStateFilter} from '../QueryStateFilter';
import i18n from './i18n';

type Props = {
    value: QueriesListFilter;
    onChange: (patch: QueriesListFilter) => void;
};

export function HistoryFilterForm({value, onChange}: Props) {
    return (
        <Flex direction="column" gap={3}>
            <Flex direction="column" gap={2}>
                <Text variant="subheader-1">{i18n('context_operation-date')}</Text>
                <QueryDateFilter value={value} onChange={onChange} />
            </Flex>
            <Flex direction="column" gap={2}>
                <Text variant="subheader-1">{i18n('context_operation-owner')}</Text>
                <QueryUserFilter value={value.user} onUpdate={(user) => onChange({user})} />
            </Flex>
            <Flex direction="column" gap={2}>
                <Text variant="subheader-1">{i18n('context_query-state')}</Text>
                <QueryStateFilter value={value.state} onUpdate={(state) => onChange({state})} />
            </Flex>
        </Flex>
    );
}
