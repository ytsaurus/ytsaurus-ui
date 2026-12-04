import React, {useMemo} from 'react';
import cn from 'bem-cn-lite';
import {QueryProgress} from '@gravity-ui/querieskit/modules/QueryProgress';
import {Flex, Link, useThemeValue} from '@gravity-ui/uikit';

import {useSelector} from '../../../../../../store/redux-hooks';
import {
    selectNodesWithProgress,
    selectProcessedGraph,
    selectQueryStartedAtMillis,
} from '../../../../../../store/selectors/query-tracker/queryPlan';
import {selectSettingsQueryTrackerGraphAutoCenter} from '../../../../../../store/selectors/settings/settings-ts';
import {useGraphColors} from '../../../../Plan/GraphColors';
import {parseGraph} from '../../../../Plan/Timeline/utils';
import {StatusCell} from '../../../../Plan/Timeline/TimelineList/StatusCell';
import {NodeName} from '../../../../Plan/components/NodeName/NodeName';
import OperationNodeInfo from '../../../../Plan/OperationNodeInfo';
import {duration, nodeHasInfo, operationsStateConfig} from '../../../../Plan/utils';
import type Plan from '../../../../Plan/Plan';
import {type PlanView} from '../../../../Plan/PlanActions';
import {adaptGraph, adaptTimeline} from '../adapters';

import './ProgressTabContent.scss';

const block = cn('yt-querieskit-progress-tab');

export type ProgressTabProps = React.ComponentProps<typeof Plan> & {
    onViewChange: (view: PlanView) => void;
};

export function ProgressTabContent({
    planView,
    onViewChange,
    isActive,
    prepareNode,
}: ProgressTabProps) {
    const graph = useSelector(selectProcessedGraph);
    const nodes = useSelector(selectNodesWithProgress);
    const queryStartedAtMillis = useSelector(selectQueryStartedAtMillis);
    const autoCenter = useSelector(selectSettingsQueryTrackerGraphAutoCenter);
    const colors = useGraphColors();
    const statusColors: Record<string, string> = {
        NotStarted: colors.operation.new,
        Started: colors.operation.started,
        InProgress: colors.operation.running,
        Finished: colors.operation.completed,
        Failed: colors.operation.failed,
        Aborted: colors.operation.aborted,
    };
    const theme = useThemeValue();
    const preparedNodes = useMemo(
        () => nodes.map((node) => (prepareNode ? prepareNode({...node}) : node)),
        [nodes, prepareNode],
    );
    const graphProps = useMemo(
        () => adaptGraph(preparedNodes, graph?.edges ?? []),
        [preparedNodes, graph],
    );
    const axes = useMemo(
        () => parseGraph({nodes: preparedNodes, colors, theme, queryStartedAtMillis}),
        [preparedNodes, colors, theme, queryStartedAtMillis],
    );
    const items = useMemo(() => adaptTimeline(axes), [axes]);

    if (!graph) {
        return null;
    }

    return (
        <QueryProgress
            active={isActive}
            view={planView === 'timeline' ? 'timeline' : 'graph'}
            onViewChange={onViewChange}
            graphProps={{
                ...graphProps,
                autoCenter,
                renderNodePopup: ({node}) => {
                    const source = preparedNodes.find(({id}) => id === node.id);
                    if (!source) {
                        return null;
                    }
                    return (
                        <Flex direction="column" gap={2}>
                            {source.url ? (
                                <Link href={source.url} target="_blank" rel="noopener noreferrer">
                                    {source.title ?? source.id}
                                </Link>
                            ) : (
                                source.title
                            )}
                            {nodeHasInfo(source) && (
                                <OperationNodeInfo key={source.id} {...source} />
                            )}
                        </Flex>
                    );
                },
            }}
            timelineProps={{
                className: block('timeline'),
                items,
                formatDuration: (milliseconds) => {
                    if (milliseconds === 0) {
                        return '0s';
                    }
                    if (milliseconds < 1000) {
                        return '<1s';
                    }
                    return duration(0, milliseconds, 'h:mm:ss');
                },
                renderItemStatus: ({item, stage, defaultContent}) => {
                    const row = axes.find(({id}) => id === item.id);
                    return row && !stage ? <StatusCell row={row} /> : defaultContent;
                },
                statuses: Object.entries(operationsStateConfig).map(([id, {title}]) => ({
                    id,
                    label: title,
                    color: statusColors[id],
                })),
                renderItemLabel: ({item, stage, defaultContent}) => {
                    const row = axes.find(({id}) => id === item.id);
                    return row && !stage ? <NodeName row={row} /> : defaultContent;
                },
            }}
        />
    );
}
