import type {CellChartData} from '@gravity-ui/querieskit/components/CellChart';

import type {NumericListMode, Result} from '../../../../../types/query-tracker/queryResult';
import {getNumericListSeries} from './chartValues';
import {getHistogramSeries} from './histogram';
import {getPerspectiveChart} from './perspectiveChart';

function getCellChart(
    cell: Result,
    name: string,
    numericListMode?: NumericListMode,
): CellChartData | undefined {
    if (numericListMode !== undefined) {
        if (numericListMode === 'list') {
            return undefined;
        }

        const series = getNumericListSeries(cell, name);

        return series && {type: numericListMode, series};
    }

    if (cell.$type === 'yql.tagged' && cell.$tag === 'perspective.chart') {
        return getPerspectiveChart(cell);
    }

    const series = getHistogramSeries(cell, name);

    return series && {type: 'histogram', series};
}

type CachedChart = {
    name: string;
    mode: NumericListMode | undefined;
    chart: CellChartData | undefined;
};

// Both QueriesKit callbacks use the same chart. A mode change only invalidates its column.
export function createCellChartResolver() {
    const cache = new WeakMap<Result, CachedChart>();

    return (cell: Result, name: string, mode?: NumericListMode) => {
        const cached = cache.get(cell);
        if (cached && cached.name === name && cached.mode === mode) {
            return cached.chart;
        }

        const chart = getCellChart(cell, name, mode);
        cache.set(cell, {name, mode, chart});

        return chart;
    };
}
