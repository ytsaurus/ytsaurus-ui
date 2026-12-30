import type {UnipikaYqlMapContainer} from '../../../../../components/Yson/StructuredYson/StructuredYsonTypes';
import type {Result} from '../../../../../types/query-tracker/queryResult';
import {convert} from '../../../../../utils/queries/format';

export type ChartValue = {
    $type: string;
    $value: unknown;
    $binary?: boolean;
};

export function getChartValue(cell: Result): ChartValue | undefined {
    // Decode without display limits so only server truncation prevents charting.
    const flags = {incomplete: false};
    const value = convert(cell.wireValue, cell.wireType, {treatValAsData: true}, flags);
    if (flags.incomplete) {
        return undefined;
    }

    return value.$type === 'yql.tagged' ? value.$value : value;
}

export function getFieldEntries(node: ChartValue): [string, ChartValue][] | undefined {
    if (node.$type !== 'yql.struct' || !Array.isArray(node.$value)) {
        return undefined;
    }

    const fields: UnipikaYqlMapContainer['$value'] = node.$value;

    return fields.map(([key, value]) => [key.$value, value]);
}

export function getFields(node: ChartValue) {
    const entries = getFieldEntries(node);

    return entries && Object.fromEntries(entries);
}

export function getItems(
    node: ChartValue | undefined,
    type: 'yql.list' | 'yql.tuple' = 'yql.list',
): ChartValue[] | undefined {
    if (node?.$type !== type) {
        return undefined;
    }

    return Array.isArray(node.$value) ? node.$value : undefined;
}

export function getNumericListSeries(cell: Result, name: string) {
    const items = getItems(getChartValue(cell));
    if (!items) {
        return undefined;
    }

    const data: (number | null)[] = [];
    for (const item of items) {
        if (item.$type === 'yql.null') {
            data.push(null);
            continue;
        }

        const number = readNumber(item);
        if (number === undefined) {
            return undefined;
        }

        data.push(number);
    }

    return data.some((point) => point !== null) ? [{name, data}] : undefined;
}

export function isNumericValue(node: ChartValue) {
    return /^yql\.(u?int(8|16|32|64)|float|double|decimal)$/.test(node.$type);
}

export function readNumber(node: ChartValue | undefined) {
    if (!node || !isNumericValue(node)) {
        return undefined;
    }

    const value = node.$value;
    if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) {
        return undefined;
    }

    if (node.$type === 'yql.int64' || node.$type === 'yql.uint64') {
        if (typeof value === 'number') {
            return Number.isSafeInteger(value) ? value : undefined;
        }

        if (!/^-?\d+$/.test(value)) {
            return undefined;
        }

        const integer = BigInt(value);
        return integer >= Number.MIN_SAFE_INTEGER && integer <= Number.MAX_SAFE_INTEGER
            ? Number(integer)
            : undefined;
    }

    const number = Number(value);

    return Number.isFinite(number) ? number : undefined;
}
