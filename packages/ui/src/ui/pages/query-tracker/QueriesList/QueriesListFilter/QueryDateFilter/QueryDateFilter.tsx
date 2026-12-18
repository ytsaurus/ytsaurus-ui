import React from 'react';
import {DatePicker} from '@gravity-ui/date-components';
import {Flex} from '@gravity-ui/uikit';
import {dateTimeParse} from '../../../../../utils/date-utils';
import {type QueriesListFilter} from '../../../../../types/query-tracker/queryList';
import i18n from './i18n';

type Props = {
    value: Pick<QueriesListFilter, 'from' | 'to'>;
    drawer?: boolean;
    onChange: (patch: Pick<QueriesListFilter, 'from' | 'to'>) => void;
};

export function QueryDateFilter({value: {from, to}, onChange, drawer}: Props) {
    return (
        <Flex alignItems="center" gap={1}>
            <DatePicker
                aria-label={i18n('context_start-date')}
                placeholder={drawer ? 'YYYY-MM-DD' : i18n('context_start-date')}
                format={drawer ? 'YYYY-MM-DD' : 'DD.MM.YYYY'}
                size={drawer ? 'm' : undefined}
                value={from === undefined ? null : dateTimeParse(from)}
                onUpdate={(value) => onChange({from: value?.valueOf()})}
                hasClear
            />
            {!drawer && ' —'}
            <DatePicker
                aria-label={i18n('context_end-date')}
                placeholder={drawer ? 'YYYY-MM-DD' : i18n('context_end-date')}
                format={drawer ? 'YYYY-MM-DD' : 'DD.MM.YYYY'}
                size={drawer ? 'm' : undefined}
                value={to === undefined ? null : dateTimeParse(to)?.startOf('day')}
                onUpdate={(value) => onChange({to: value?.endOf('day').valueOf()})}
                hasClear
            />
        </Flex>
    );
}
