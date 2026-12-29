import type {CellChartBin} from '@gravity-ui/querieskit/components/CellChart';

import {getHistogramShape} from '../../../../../components/SchemaDataType/dataTypes';
import type {Result} from '../../../../../types/query-tracker/queryResult';
import {
    type ChartValue,
    getChartValue,
    getFieldEntries,
    getFields,
    getItems,
    readNumber,
} from './chartValues';

type HistogramSeries = {name: string; data: CellChartBin[]};
type HistogramPoint = {center: number; count: number};

export function getHistogramSeries(cell: Result, name: string): HistogramSeries[] | undefined {
    const shape = getHistogramShape(cell.wireType);
    if (!shape) {
        return undefined;
    }

    const value = getChartValue(cell);
    if (!value) {
        return undefined;
    }

    if (shape.kind === 'single') {
        const data = readHistogram(value);

        return data && [{name, data}];
    }

    const entries = getHistogramEntries(value, shape.kind, name);
    if (!entries?.length || ('size' in shape && entries.length !== shape.size)) {
        return undefined;
    }

    const series: HistogramSeries[] = [];
    for (const [seriesName, histogram] of entries) {
        const data = readHistogram(histogram);
        if (!data) {
            return undefined;
        }

        series.push({name: seriesName, data});
    }

    return series;
}

function getHistogramEntries(
    value: ChartValue,
    kind: 'struct' | 'tuple' | 'list',
    name: string,
): [string, ChartValue][] | undefined {
    if (kind === 'struct') {
        return getFieldEntries(value);
    }

    const items = getItems(value, kind === 'tuple' ? 'yql.tuple' : 'yql.list');

    return items?.map((item, index) => [`${name}[${index}]`, item]);
}

function readHistogram(value: ChartValue): CellChartBin[] | undefined {
    const fields = getFields(value);
    if (!fields) {
        return undefined;
    }

    const {Kind, Min, Max, Bins} = fields;
    if (Kind && (Kind.$binary || typeof Kind.$value !== 'string' || Kind.$value.endsWith('Cdf'))) {
        return undefined;
    }

    const bins = getItems(Bins);
    if (!bins?.length) {
        return undefined;
    }

    const min = readNumber(Min);
    const max = readNumber(Max);
    if (min === undefined || max === undefined || min >= max) {
        return undefined;
    }

    const points: HistogramPoint[] = [];
    for (const bin of bins) {
        const point = getFields(bin);
        if (!point) {
            return undefined;
        }

        const {Position, Frequency} = point;
        const center = readNumber(Position);
        const count = readNumber(Frequency);
        if (center === undefined || center < min || center > max) {
            return undefined;
        }
        if (count === undefined || count < 0) {
            return undefined;
        }
        if (points.length && center <= points[points.length - 1].center) {
            return undefined;
        }

        points.push({center, count});
    }

    return buildIntervals(points, min, max);
}

// YQL stores centers. QueriesKit needs intervals bounded by the midpoints between centers.
function buildIntervals(points: HistogramPoint[], min: number, max: number): CellChartBin[] {
    return points.map(({center, count}, index) => {
        const previous = points[index - 1];
        const next = points[index + 1];

        return {
            from: previous ? (previous.center + center) / 2 : min,
            to: next ? (center + next.center) / 2 : max,
            count,
        };
    });
}
