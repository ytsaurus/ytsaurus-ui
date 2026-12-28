import React, {type ComponentType, useEffect} from 'react';
import {useSelector} from '../../../../store/redux-hooks';
import {selectCluster} from '../../../../store/selectors/global';
import {selectPath, selectTransaction} from '../../../../store/selectors/navigation';
import {selectConsumerDiagnostics} from '../../../../store/selectors/navigation/tabs/consumer';

import ErrorBoundary from '../../../../containers/ErrorBoundary/ErrorBoundary';
import WithStickyToolbar from '../../../../components/WithStickyToolbar/WithStickyToolbar';
import {Toolbar} from '../../../../components/WithStickyToolbar/Toolbar/Toolbar';
import {CONSUMER_MODE} from '../../../../constants/navigation/tabs/consumer';
import {type TPerformanceCounters} from '../../../../store/reducers/navigation/tabs/queue/types';
import {type YTError} from '../../../../types';

import {QueueError} from '../Queue/QueueError';

import TargetQueue from './TargetQueue/TargetQueue';
import Meta from './Meta/Meta';
import ConsumerToolbar from './Toolbar/Toolbar';
import {RegisterConsumerDialog} from './modals/RegisterDialog';
import ConsumerMetrics from './views/ConsumerMetrics/ConsumerMetrics';
import Partitions from './views/Partitions/Partitions';
import PartitionsExtraControls from './views/Partitions/PartitionsExtraControls';

const VIEWS: Record<CONSUMER_MODE, {ExtraControls: ComponentType; View: ComponentType}> = {
    [CONSUMER_MODE.METRICS]: {ExtraControls: () => null, View: ConsumerMetrics},
    [CONSUMER_MODE.PARTITIONS]: {ExtraControls: PartitionsExtraControls, View: Partitions},
};

const emptyView: {ExtraControls: ComponentType; View: ComponentType} = {
    ExtraControls: () => null,
    View: () => null,
};

export const ConsumerBase: React.VFC<PropsFromRedux> = ({
    loadConsumerStatus,
    cancelConsumerStatus,
    owner,
    partitionCount,
    queueAgentHost,
    readDataWeightRate,
    readRowCountRate,
    consumerMode,
    statusError,
    statusRequestError,
    statusLoaded,
}) => {
    const cluster = useSelector(selectCluster);
    const path = useSelector(selectPath);
    const transaction = useSelector(selectTransaction);

    useEffect(() => {
        loadConsumerStatus();
        return cancelConsumerStatus;
    }, [loadConsumerStatus, cancelConsumerStatus, cluster, path, transaction]);

    const {ExtraControls, View} = VIEWS[consumerMode] ?? emptyView;
    const {errors, warnings} = useSelector(selectConsumerDiagnostics);

    if (statusRequestError) {
        return <QueueError error={statusRequestError} topMargin="none" />;
    }

    return (
        <ErrorBoundary>
            {!statusError && <TargetQueue />}
            <Meta
                error={statusError}
                errors={errors}
                warnings={warnings}
                loading={!statusLoaded}
                owner={owner}
                partitionCount={partitionCount}
                queueAgentHost={queueAgentHost}
                readDataWeightRate={readDataWeightRate}
                readRowCountRate={readRowCountRate}
            />
            {!statusError && (
                <>
                    <WithStickyToolbar
                        toolbar={
                            <Toolbar
                                itemsToWrap={[
                                    {
                                        node: <ConsumerToolbar extras={ExtraControls} />,
                                        growable: true,
                                    },
                                ]}
                            />
                        }
                        content={<View />}
                    />
                    <RegisterConsumerDialog />
                </>
            )}
        </ErrorBoundary>
    );
};
type PropsFromRedux = {
    owner: string | undefined;
    partitionCount: number | undefined;
    queueAgentHost: string | undefined;
    readDataWeightRate?: TPerformanceCounters;
    readRowCountRate?: TPerformanceCounters;
    consumerMode: CONSUMER_MODE;
    statusError: YTError | undefined;
    statusRequestError: YTError | null;
    statusLoaded: boolean;
    loadConsumerStatus: () => void;
    cancelConsumerStatus: () => void;
};
