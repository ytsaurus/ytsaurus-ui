import type {CellChartData} from '@gravity-ui/querieskit/components/CellChart';

import type {Result} from '../../../../../types/query-tracker/queryResult';
import {getHistogramSeries} from './histogram';

function getCellChart(cell: Result, name: string): CellChartData | undefined {
    const series = getHistogramSeries(cell, name);

    return series && {type: 'histogram', series};
}

export function createCellChartResolver() {
    // Both callbacks need the same chart without decoding the wire value twice.
    const charts = new WeakMap<Result, CellChartData | undefined>();
    function getChart(cell: Result, name: string) {
        if (!charts.has(cell)) {
            charts.set(cell, getCellChart(cell, name));
        }

        return charts.get(cell);
    }

    return getChart;
}
