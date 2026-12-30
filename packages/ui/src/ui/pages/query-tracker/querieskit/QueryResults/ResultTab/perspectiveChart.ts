import {convertPerspectiveChart} from '@gravity-ui/querieskit/helpers/convertPerspectiveChart';
import type {Result} from '../../../../../types/query-tracker/queryResult';
import {
    type ChartValue,
    getChartValue,
    getFieldEntries,
    getFields,
    getItems,
    isNumericValue,
    readNumber,
} from './chartValues';

export function getPerspectiveChart(cell: Result) {
    const value = getChartValue(cell);
    const fields = value && getFields(value);
    if (fields?.config?.$type !== 'yql.json') {
        return undefined;
    }

    const items = getItems(fields.payload);
    if (!items) {
        return undefined;
    }

    const rows = [];
    for (const item of items) {
        const row = readRow(item);
        if (!row) {
            return undefined;
        }

        rows.push(row);
    }

    const result = convertPerspectiveChart({config: fields.config.$value, payload: rows});

    return result.status === 'ready' ? result.chart : undefined;
}

function readRow(item: ChartValue) {
    const fields = getFieldEntries(item);
    if (!fields) {
        return undefined;
    }

    const entries: [string, string | number | boolean | null][] = [];
    for (const [name, field] of fields) {
        const value = isNumericValue(field) ? readNumber(field) : field.$value;
        if (field.$binary || !isPrimitive(value)) {
            return undefined;
        }

        entries.push([name, value]);
    }

    return Object.fromEntries(entries);
}

function isPrimitive(value: unknown): value is string | number | boolean | null {
    return (
        value === null ||
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
    );
}
