import React from 'react';
import {type ResolveThunks, connect} from 'react-redux';
import {useSelector} from '../../../../store/redux-hooks';
import ypath from '../../../../common/thor/ypath';
import {type RootState} from '../../../../store/reducers';
import {type getQueueConsumerRole} from '../../../../utils/navigation/getQueueConsumerRole';

import {useDisableMaxContentWidth} from '../../../../containers/MaxContentWidth';

import {
    performReplicaAction,
    toggleReplicatedTableSortOrder,
} from '../../../../store/actions/navigation/content/replicated-table';
import {updateEnableReplicatedTableTracker} from '../../../../store/actions/navigation/content/replicated-table-tracker';
import {selectAttributes, selectPath} from '../../../../store/selectors/navigation';
import {useRumMeasureStop} from '../../../../rum/RumUiContext';
import {RumMeasureTypes} from '../../../../rum/rum-measure-types';
import {useAppRumMeasureStart} from '../../../../rum/rum-app-measures';
import {isFinalLoadingStatus} from '../../../../utils/utils';

import {
    selectAllowEnableReplicatedTracker,
    selectNavigationReplicatedTableLoadingStatus,
    selectReplicatedTableData,
    selectReplicatedTableSortSettings,
} from '../../../../store/selectors/navigation/content/replicated-table';

import './ReplicatedTable.scss';

import {ReplicatedTableBase} from './ReplicatedTableBase';
import {useReplicaStatuses} from '../../../../store/api/navigation/replica-statuses';
const mapStateToProps = (state: RootState) => {
    const {loading, loaded, error, errorData, replicas} = selectReplicatedTableData(state);
    const allowEnableReplicatedTracker = selectAllowEnableReplicatedTracker(state);
    const path: string = selectPath(state);
    const attributes: Parameters<typeof getQueueConsumerRole>[0] & {atomicity?: string} =
        selectAttributes(state);
    const sortState = selectReplicatedTableSortSettings(state);

    const enable_replicated_table_tracker: boolean | undefined = ypath.getValue(
        attributes,
        '/replicated_table_options/enable_replicated_table_tracker',
    );
    const type: string = ypath.getValue(attributes, '/type');
    const tableMode: 'with-auto-switch' | 'default' = allowEnableReplicatedTracker
        ? 'with-auto-switch'
        : 'default';

    return {
        loading,
        loaded,
        error,
        errorData,
        path,
        replicas,
        attributes,
        tableMode,
        enable_replicated_table_tracker,
        type,
        sortState,
    };
};

const mapDispatchToProps = {
    performReplicaAction,
    updateEnableReplicatedTableTracker,
    toggleReplicatedTableSortOrder,
};

export type ReplicatedTableConnectedProps = ReturnType<typeof mapStateToProps> &
    ResolveThunks<typeof mapDispatchToProps>;

const ReplicatedTableConnected = connect(mapStateToProps, mapDispatchToProps)(ReplicatedTableBase);

export default function ReplicatedTableWithRum() {
    useDisableMaxContentWidth();
    const {diagnostics} = useReplicaStatuses();

    const replicatedTableLoadState = useSelector(selectNavigationReplicatedTableLoadingStatus);

    useAppRumMeasureStart({
        type: RumMeasureTypes.NAVIGATION_CONTENT_REPLICATED_TABLE,
        startDeps: [replicatedTableLoadState],
        allowStart: ([loadState]) => {
            return !isFinalLoadingStatus(loadState);
        },
    });

    useRumMeasureStop({
        type: RumMeasureTypes.NAVIGATION_CONTENT_REPLICATED_TABLE,
        stopDeps: [replicatedTableLoadState],
        allowStop: ([loadState]) => {
            return isFinalLoadingStatus(loadState);
        },
    });

    return <ReplicatedTableConnected diagnostics={diagnostics} />;
}
