import {type ProcessedNode} from '../utils';
import {getPlanTableLink} from './tables';
import {getOperationPageUrlFromNodeProgress} from './getOperationPageUrlFromNodeProgress';

export const preparePlanNode = (
    node: ProcessedNode,
    operationIdToCluster: Map<string, string>,
): ProcessedNode => {
    if (node.type === 'in' || node.type === 'out') {
        node.url = getPlanTableLink(node.title)?.url;
        return node;
    }

    node.url = getOperationPageUrlFromNodeProgress(node.progress, operationIdToCluster);

    return node;
};
