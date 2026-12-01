import {createTabularChartSource} from '@gravity-ui/querieskit/helpers/createTabularChartSource';
import type {ChartDataResolver, ChartSeries, TabularChartField} from '@gravity-ui/querieskit';
import type {QueryResultReadyState, Result} from '../../../../../types/query-tracker/queryResult';
import {
    DateTime64Types,
    DateTimeTypes,
    NumberTypes,
} from '../../../../../types/query-tracker/yqlTypes';

function fieldType(cell: Result): TabularChartField['type'] | undefined {
    if ([...NumberTypes, 'yql.int8', 'yql.int16', 'yql.uint16'].includes(cell.$type)) {
        return 'number';
    }
    if ([...DateTimeTypes, ...DateTime64Types].includes(cell.$type)) {
        return 'datetime';
    }
    if (typeof cell.$value === 'string' || typeof cell.$value === 'boolean') {
        return 'string';
    }
    return undefined;
}

function pointValue(cell?: Result) {
    if (!cell || cell.$value === null || cell.$value === undefined) {
        return undefined;
    }
    const type = fieldType(cell);
    if (!type) {
        return undefined;
    }
    if (type === 'string') {
        return String(cell.$value);
    }
    let value = Number(cell.$value);
    if (type === 'datetime') {
        if (cell.$type === 'yql.date' || cell.$type === 'yql.date64') {
            value *= 86400000;
        } else if (cell.$type === 'yql.timestamp' || cell.$type === 'yql.timestamp64') {
            value /= 1000;
        } else {
            value *= 1000;
        }
    }
    return Number.isFinite(value) ? value : undefined;
}

function prepareTreemapSeries(
    rows: QueryResultReadyState['results'],
    levels: string[],
    valueFieldId: string,
): Extract<ChartSeries, {type: 'treemap'}> {
    const nodes = new Map<string, {id: string; name: string; parentId?: string; value?: number}>();
    for (const row of rows) {
        const measure = pointValue(row[valueFieldId]);
        const labels = levels.map((id) => pointValue(row[id]));
        if (
            typeof measure !== 'number' ||
            measure <= 0 ||
            labels.some((value) => value === undefined)
        ) {
            continue;
        }
        labels.forEach((label, index) => {
            const id = JSON.stringify(labels.slice(0, index + 1));
            const node = nodes.get(id) ?? {
                id,
                name: String(label),
                parentId: index ? JSON.stringify(labels.slice(0, index)) : undefined,
            };
            if (index === labels.length - 1) {
                node.value = (node.value ?? 0) + measure;
            }
            nodes.set(id, node);
        });
    }
    return {type: 'treemap', seriesId: 'treemap', name: valueFieldId, data: [...nodes.values()]};
}

function prepareSankeySeries(
    rows: QueryResultReadyState['results'],
    sourceFieldId: string,
    targetFieldId: string,
    valueFieldId: string,
): Extract<ChartSeries, {type: 'sankey'}> {
    const flows = new Map<string, Map<string, number>>();
    for (const row of rows) {
        const measure = pointValue(row[valueFieldId]);
        const source = pointValue(row[sourceFieldId]);
        const target = pointValue(row[targetFieldId]);
        if (
            typeof measure !== 'number' ||
            measure <= 0 ||
            source === undefined ||
            target === undefined
        ) {
            continue;
        }
        // Charts uses the displayed name as node identity. Keep the two stages distinct,
        // even when both bindings refer to the same field or contain the same values.
        const from = `1. ${sourceFieldId}: ${source}`;
        const to = `2. ${targetFieldId}: ${target}`;
        const links = flows.get(from) ?? new Map<string, number>();
        links.set(to, (links.get(to) ?? 0) + measure);
        flows.set(from, links);
        if (!flows.has(to)) {
            flows.set(to, new Map());
        }
    }
    return {
        type: 'sankey',
        seriesId: 'sankey',
        name: valueFieldId,
        data: [...flows].map(([name, links]) => ({
            name,
            links: [...links].map(([target, value]) => ({name: target, value})),
        })),
    };
}

export function prepareChartSource(result?: Pick<QueryResultReadyState, 'results' | 'columns'>) {
    const rows = result?.results ?? [];
    const names = new Set([
        ...(result?.columns.map(({name}) => name) ?? []),
        ...rows.flatMap(Object.keys),
    ]);
    const fields: TabularChartField[] = [];
    for (const id of names) {
        const cell = rows.find((row) => pointValue(row[id]) !== undefined)?.[id];
        const type = cell && fieldType(cell);
        if (id && type) {
            fields.push({id, name: id, type});
        }
    }
    const source = createTabularChartSource({
        fields,
        rows,
        getValue: (row, id) => pointValue(row[id]),
    });
    const resolveChartData: ChartDataResolver = (values) => {
        if (values.chartType !== 'treemap' && values.chartType !== 'sankey') {
            return source.resolveChartData(values);
        }
        const dimensions =
            values.chartType === 'treemap'
                ? values.levels.map(({fieldId}) => fieldId)
                : [values.sourceFieldId, values.targetFieldId];
        const fieldIds = [...dimensions, values.valueFieldId].filter(
            (id) => !fields.some((field) => field.id === id),
        );
        if (fieldIds.length) {
            return {status: 'missing-fields', fieldIds};
        }
        let series: ChartSeries;
        if (values.chartType === 'treemap') {
            series = prepareTreemapSeries(rows, dimensions, values.valueFieldId);
        } else {
            series = prepareSankeySeries(
                rows,
                values.sourceFieldId,
                values.targetFieldId,
                values.valueFieldId,
            );
        }
        return series.data.length
            ? {status: 'ready', data: {series: {data: [series]}}}
            : {status: 'empty-data'};
    };
    return {
        ...source,
        chartTypeOptions: [
            ...source.chartTypeOptions,
            {value: 'treemap' as const, content: 'Treemap'},
            {value: 'sankey' as const, content: 'Sankey'},
        ],
        resolveChartData,
    };
}
