import {type QueryStatisticsItem} from '@gravity-ui/querieskit/modules/QueryStatistics';

import {type Statistic, type StatisticTree} from '../../../../../components/StatisticTable/types';

function isMetric(value: Statistic | StatisticTree): value is Statistic {
    // Match the existing StatisticTable classification, including empty metrics.
    return typeof Object.values(value)[0] !== 'object';
}

export function adaptStatistics(
    statistics: StatisticTree,
    path: string[] = [],
): QueryStatisticsItem[] {
    const metrics: QueryStatisticsItem[] = [];
    const groups: QueryStatisticsItem[] = [];
    const names = Object.keys(statistics).sort();

    for (const name of names) {
        const value = statistics[name];
        const itemPath = [...path, name];
        const id = JSON.stringify(itemPath);
        if (isMetric(value)) {
            metrics.push({
                id,
                name,
                values: {
                    min: value.min,
                    max: value.max,
                    sum: value.sum,
                    count: value.count,
                    last: value.last,
                },
            });
        } else {
            groups.push({id, name, children: adaptStatistics(value, itemPath)});
        }
    }

    // StatisticTable shows sorted leaves before sorted groups at each level.
    return [...metrics, ...groups];
}
