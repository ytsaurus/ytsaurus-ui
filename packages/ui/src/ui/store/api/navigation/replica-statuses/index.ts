import {useCallback, useEffect, useMemo} from 'react';
import {skipToken} from '@reduxjs/toolkit/query';

import {useDispatch, useSelector} from '../../../redux-hooks';
import {abortAndReset, loadReplicas} from '../../../actions/navigation/content/replicated-table';
import {
    selectReplicatedTableData,
    selectReplicatedTableReplicasMap,
} from '../../../selectors/navigation/content/replicated-table';
import {useUpdaterWithMemoizedParams} from '../../../../hooks/use-updater';
import {selectCluster} from '../../../selectors/global';
import {type ReplicatedTableContext} from '../../../reducers/navigation/content/replicated-table';
import {selectAttributes, selectPath, selectTransaction} from '../../../selectors/navigation';
import {getQueueConsumerRole} from '../../../../utils/navigation/getQueueConsumerRole';

import {rootApi} from '../..';
import {type ReplicaStatuses, type ReplicaStatusesArgs, fetchReplicaStatuses} from './endpoints';

export const replicaStatusesApi = rootApi.injectEndpoints({
    endpoints: (build) => ({
        replicaStatuses: build.query<ReplicaStatuses, ReplicaStatusesArgs>({
            queryFn: fetchReplicaStatuses,
        }),
    }),
});

export const {useReplicaStatusesQuery} = replicaStatusesApi;
export type {ReplicaDiagnostics} from './endpoints';

export function useReplicaStatuses() {
    const dispatch = useDispatch();
    const cluster = useSelector(selectCluster);
    const path = useSelector(selectPath);
    const transaction = useSelector(selectTransaction);
    const state = useSelector(selectReplicatedTableData);
    const attributes = useSelector(selectAttributes);
    const role = getQueueConsumerRole(attributes);
    const replicasMap = useSelector(selectReplicatedTableReplicasMap);
    const replicas = useMemo(
        () =>
            Object.entries(replicasMap).flatMap(([id, replica]) =>
                replica ? [{id, cluster: replica.cluster_name, path: replica.replica_path}] : [],
            ),
        [replicasMap],
    );
    const load = useCallback(() => dispatch(loadReplicas()), [dispatch]);
    const cancel = useCallback(() => dispatch(abortAndReset()), [dispatch]);
    useUpdaterWithMemoizedParams<[ReplicatedTableContext]>(
        load,
        {destructFn: cancel},
        {
            cluster,
            path,
            transaction,
        },
    );

    const enabled = state.loaded && role !== undefined;
    const query = useReplicaStatusesQuery(enabled ? {replicas} : skipToken, {
        refetchOnMountOrArgChange: true,
    });
    const {refetch, isUninitialized} = query;
    // Reload diagnostics when the list is refreshed, even if its paths have not changed.
    useEffect(() => {
        if (!isUninitialized) {
            refetch();
        }
    }, [replicas, refetch, isUninitialized]);

    return {
        replicas,
        diagnostics: enabled ? query.currentData : undefined,
        error: state.errorData,
        loading: !state.loaded && !state.error,
    };
}
