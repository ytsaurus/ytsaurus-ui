import React, {useMemo} from 'react';
import cn from 'bem-cn-lite';
import {
    QueryStatistics,
    type QueryStatisticsProps,
} from '@gravity-ui/querieskit/modules/QueryStatistics';

import {useSelector} from '../../../../../store/redux-hooks';
import {selectProgressYQLStatistics} from '../../../../../store/selectors/query-tracker/query';
import format from '../../../../../common/hammer/format';
import {formatByUnit} from '../../../../../components/StatisticTable/utils';
import ErrorBoundary from '../../../../../containers/ErrorBoundary/ErrorBoundary';
import {adaptStatistics} from './adapters';

import './StatisticsTab.scss';

const block = cn('yt-querieskit-statistics-tab');

const formatValue: NonNullable<QueryStatisticsProps['formatValue']> = (value, {column, item}) => {
    if (column === 'avg') {
        const {sum, count} = item.values;
        if (!sum || !count) {
            return format.NO_VALUE;
        }
        const average = sum / count;
        return formatByUnit(average, undefined, average < 1 ? {significantDigits: 6} : undefined);
    }
    return format.Number(value);
};

export function StatisticsTab() {
    const statistics = useSelector(selectProgressYQLStatistics);
    const data = useMemo(() => (statistics ? adaptStatistics(statistics) : []), [statistics]);

    if (!statistics) {
        return null;
    }

    return (
        <ErrorBoundary>
            <QueryStatistics
                className={block()}
                data={data}
                fixedHeader
                virtual={false}
                visibleColumns={['min', 'max', 'avg', 'sum', 'count']}
                formatValue={formatValue}
            />
        </ErrorBoundary>
    );
}
