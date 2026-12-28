import {type QueryItem, isSingleProgress} from '../../../types/query-tracker/api';
import {buildOperationUrl} from '../QueryResults/helpers/buildOperationUrl';

// The operation an engine tells in the progress of a query.
export function getQueryOperation(query: QueryItem): {id: string; url: string} | undefined {
    const progress = isSingleProgress(query.progress) ? query.progress : undefined;
    // A query started without a cluster in its settings runs on the default one of the engine.
    const cluster = progress?.cluster ?? query.settings?.cluster;

    if (!progress?.operation_id || !cluster) {
        return undefined;
    }

    return {id: progress.operation_id, url: buildOperationUrl(cluster, progress.operation_id)};
}
