import {type QueryProgressProps} from '@gravity-ui/querieskit/modules/QueryProgress';

import {type DataType, isComplexDataType} from '../../../Plan/models/dataTypes';
import {type NodeDetails, type NodeProgress, type Stream} from '../../../Plan/models/plan';
import {getResultType} from '../../../Plan/services/resultTable';
import {type OperationSchemas, isOperationFinished} from '../../../Plan/utils';

type GraphNode = QueryProgressProps['graphProps']['nodes'][number];
type Popup = NonNullable<GraphNode['popup']>;
type Detail = NonNullable<Popup['details']>[number];

export function adaptStages(
    progress: NodeProgress | undefined,
    queryFinish: string | undefined,
    now: number,
) {
    if (!progress?.stages) {
        return [];
    }

    // Each stage is a separate entry, including repeated stage names.
    const stages = Object.entries(progress.stages).flatMap(([name, stage]) =>
        typeof stage === 'string' ? [[name, stage]] : Object.entries<string>(stage),
    );
    const finish = progress.finishedAt ?? queryFinish;
    const end = finish ? Date.parse(finish) : now;

    return stages.flatMap(([name, time], index) => {
        const start = Date.parse(time);
        const next = stages[index + 1];
        let stop = end;
        if (next) {
            stop = Date.parse(next[1]);
        } else if (!finish && isOperationFinished(progress.state)) {
            stop = start;
        }
        const duration = stop - start;
        return Number.isFinite(duration) && duration >= 0 ? [{name, duration}] : [];
    });
}

function adaptStream(stream: Stream): Detail {
    return {
        name: stream.Name,
        children: stream.Children?.flatMap((group) => group.map(adaptStream)),
    };
}

export function adaptDetails(details: NodeDetails | undefined, decode: (value: string) => string) {
    const items: Detail[] = [];
    if (details?.Streams) {
        items.push({
            name: 'Streams',
            children: Object.entries(details.Streams).map(([name, streams]) => ({
                name,
                children: streams.map(adaptStream),
            })),
        });
    }
    for (const name of ['InputColumns', 'InputKeyFilterColumns'] as const) {
        const columns = details?.[name];
        if (!columns) {
            continue;
        }
        if (Array.isArray(columns) && columns.some(Array.isArray)) {
            columns.forEach((group, index) => {
                items.push({
                    name: `${name} #${index + 1}`,
                    value: [group].flat().map(decode),
                });
            });
        } else {
            items.push({name, value: [columns].flat(2).map(decode)});
        }
    }
    return items;
}

function formatType(type: DataType): string {
    let result: string = type.name;
    if (isComplexDataType(type)) {
        let args: string[];
        if ('struct' in type) {
            args = type.struct.map((field) => `${field.key}: ${formatType(field.type)}`);
        } else if (type.name === 'Enum') {
            args = type.type.map((item) => String(item.name));
        } else {
            args = [type.type].flat().map(formatType);
        }
        result += `<${args.join(', ')}>`;
    } else if (type.params?.length) {
        result += `(${type.params.join(', ')})`;
    }
    for (const tag of type.tags ?? []) {
        result = `Tagged<${result}, ${tag}>`;
    }
    return type.optional ? result + '?'.repeat(type.optionalLevel ?? 1) : result;
}

export function adaptSchemas(schemas: OperationSchemas['inputs'] = []) {
    return schemas.flatMap(({name, type}) => {
        const result = getResultType(type);
        if (result.resultType !== 'table' && result.resultType !== 'row') {
            return [];
        }
        const columns = result.scheme.map((field) => ({
            name: field.name,
            type: formatType(field.type),
        }));
        return [{name, columns}];
    });
}
