import React, {type ComponentType, useEffect} from 'react';
import {useSelector} from '../../../../store/redux-hooks';
import {selectCluster} from '../../../../store/selectors/global';
import {selectPath, selectTransaction} from '../../../../store/selectors/navigation';

import ErrorBoundary from '../../../../containers/ErrorBoundary/ErrorBoundary';
import WithStickyToolbar from '../../../../components/WithStickyToolbar/WithStickyToolbar';
import {Toolbar} from '../../../../components/WithStickyToolbar/Toolbar/Toolbar';
import {QUEUE_MODE} from '../../../../constants/navigation/tabs/queue';
import {type TPerformanceCounters} from '../../../../store/reducers/navigation/tabs/queue/types';
import {type YTError} from '../../../../types';
import {selectQueueStatusDataAlerts} from '../../../../store/selectors/navigation/tabs/queue';

import Meta from './Meta/Meta';
import QueueToolbar from './Toolbar/Toolbar';
import QueueMetrics from './views/QueueMetrics/QueueMetrics';
import Consumers from './views/Consumers/Consumers';
import ConsumersExtraControls from './views/Consumers/ConsumersExtraControls';
import Partitions from './views/Partitions/Partitions';
import PartitionsExtraControls from './views/Partitions/PartitionsExtraControls';

import {Exports} from './views/Exports/Exports';
import {ExportsExtraControls} from './views/Exports/ExportsExtraControls';
import {QueueError} from './QueueError';

const emptyView = {ExtraControls: () => null, View: () => null};

const VIEWS: Record<QUEUE_MODE, {ExtraControls: ComponentType; View: ComponentType}> = {
    [QUEUE_MODE.METRICS]: {ExtraControls: () => null, View: QueueMetrics},
    [QUEUE_MODE.PARTITIONS]: {ExtraControls: PartitionsExtraControls, View: Partitions},
    [QUEUE_MODE.CONSUMERS]: {ExtraControls: ConsumersExtraControls, View: Consumers},
    [QUEUE_MODE.EXPORTS]: {ExtraControls: ExportsExtraControls, View: Exports},
};

export const QueueBase: React.VFC<PropsFromRedux> = ({
    loadQueueStatus,
    cancelQueueStatus,
    family,
    partitionCount,
    queueAgentHost,
    writeDataWeightRate,
    writeRowCountRate,
    queueMode,
    statusError,
    statusRequestError,
    statusLoaded,
}) => {
    const cluster = useSelector(selectCluster);
    const path = useSelector(selectPath);
    const transaction = useSelector(selectTransaction);

    useEffect(() => {
        loadQueueStatus();
        return cancelQueueStatus;
    }, [loadQueueStatus, cancelQueueStatus, cluster, path, transaction]);

    const {ExtraControls, View} = VIEWS[queueMode] ?? emptyView;

    const items = useSelector(selectQueueStatusDataAlerts);

    if (statusRequestError) {
        return <QueueError error={statusRequestError} topMargin="none" />;
    }

    return (
        <ErrorBoundary>
            <Meta
                error={statusError}
                warnings={Object.values(items ?? {})}
                loading={!statusLoaded}
                family={family}
                partitionCount={partitionCount}
                queueAgentHost={queueAgentHost}
                writeDataWeightRate={writeDataWeightRate}
                writeRowCountRate={writeRowCountRate}
            />
            {!statusError && (
                <WithStickyToolbar
                    toolbar={
                        <Toolbar
                            itemsToWrap={[
                                {node: <QueueToolbar extras={ExtraControls} />, growable: true},
                            ]}
                        />
                    }
                    content={<View />}
                />
            )}
        </ErrorBoundary>
    );
};
type PropsFromRedux = {
    family: string | undefined;
    partitionCount: number | undefined;
    queueAgentHost: string | undefined;
    writeDataWeightRate?: TPerformanceCounters;
    writeRowCountRate?: TPerformanceCounters;
    queueMode: QUEUE_MODE;
    statusError: YTError | undefined;
    statusRequestError: YTError | null;
    statusLoaded: boolean;
    loadQueueStatus: () => void;
    cancelQueueStatus: () => void;
};
