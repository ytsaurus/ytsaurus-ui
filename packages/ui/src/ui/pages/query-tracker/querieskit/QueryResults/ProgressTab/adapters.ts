import {type QueryProgressProps} from '@gravity-ui/querieskit/modules/QueryProgress';
import {type QueryTimelineItem} from '@gravity-ui/querieskit/modules/QueryTimeline';

import {type ProcessedGraph, type ProcessedNode} from '../../../Plan/utils';
import {type RawAxis} from '../../../Plan/Timeline/utils';
import {getOperationType} from '../../../Plan/GraphEditor/helpers/getOperationType';
import {OperationType} from '../../../Plan/GraphEditor/enums';
import {type NodeState} from '../../../Plan/models/plan';

type GraphProps = QueryProgressProps['graphProps'];
type GraphNode = GraphProps['nodes'][number];

const statuses = {
    Started: 'waiting',
    InProgress: 'running',
    Finished: 'completed',
    Failed: 'failed',
    Aborted: 'aborted',
} satisfies Record<NodeState, GraphNode['status']>;

export function adaptGraph(nodes: ProcessedNode[], edges: ProcessedGraph['edges']): GraphProps {
    return {
        nodes: nodes.map((node): GraphNode => {
            const type = getOperationType(node.title ?? '', node.type);
            let operationType: GraphNode['operationType'];
            if (type !== OperationType.Table) {
                operationType = type === OperationType.MapReduce ? 'map-reduce' : type;
            }
            let kind: GraphNode['kind'] = 'operation';
            if (node.type === 'in') {
                kind = 'input';
            } else if (node.type === 'out') {
                kind = 'output';
            }
            return {
                id: node.id,
                kind,
                name: node.title ?? node.id,
                label: node.label,
                operationType,
                status: node.progress?.state ? statuses[node.progress.state] : 'not-started',
                progress: node.progress,
            };
        }),
        edges: edges.map((edge, index) => ({
            id: JSON.stringify([edge.from, edge.to, index]),
            source: edge.from,
            target: edge.to,
        })),
    };
}

export function adaptTimeline(axes: RawAxis[]): QueryTimelineItem[] {
    return axes.map((axis) => {
        const running = axis.node.progress?.state === 'InProgress';
        const hasInterval =
            Number.isFinite(axis.from) && Number.isFinite(axis.to) && axis.to >= axis.from;
        return {
            id: axis.id,
            label: axis.node.title ?? axis.label,
            status: axis.status,
            interval: hasInterval
                ? {start: axis.from, end: running ? undefined : axis.to}
                : undefined,
            stages: axis.events.slice(1).flatMap((event, index, events) => {
                if (
                    !Number.isFinite(event.from) ||
                    !Number.isFinite(event.to) ||
                    event.to < event.from
                ) {
                    return [];
                }
                return [
                    {
                        id: String(event.id),
                        label: event.name ?? '',
                        color: event.colors[event.trackIndex]?.color,
                        interval: {
                            start: event.from,
                            end: running && index === events.length - 1 ? undefined : event.to,
                        },
                    },
                ];
            }),
            progress: axis.node.progress,
        };
    });
}
