import {type QueryHistoryRow} from '@gravity-ui/querieskit';
import {QueryStatus} from '../../../types/query-tracker';

export const QUERY_STATUS_MAP: Record<QueryStatus, QueryHistoryRow['status']> = {
    [QueryStatus.DRAFT]: 'draft',
    [QueryStatus.PENDING]: 'running',
    [QueryStatus.RUNNING]: 'running',
    [QueryStatus.COMPLETING]: 'running',
    [QueryStatus.FAILING]: 'running',
    [QueryStatus.ABORTING]: 'running',
    [QueryStatus.COMPLETED]: 'completed',
    [QueryStatus.FAILED]: 'failed',
    [QueryStatus.ABORTED]: 'aborted',
};
