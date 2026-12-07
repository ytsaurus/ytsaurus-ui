import type {ErrorTreeItem} from '@gravity-ui/querieskit';

import type {QueryError} from '../../../../../types/query-tracker/api';
import {getNodeSeverityType} from '../../../QueryResults/ErrorTree/helpers/getNodeSeverityType';

export function adaptQueryError(error: QueryError, id = 'root'): ErrorTreeItem {
    const {isInfo, isWarning} = getNodeSeverityType(error);

    let severity: ErrorTreeItem['severity'] = 'error';
    if (isInfo) {
        severity = 'info';
    } else if (isWarning) {
        severity = 'warning';
    }

    return {
        id,
        message: error.message,
        severity,
        severityLabel: error.attributes?.severity || 'Error',
        code: error.code || undefined,
        attributes: error.attributes,
        position: error.attributes?.start_position,
        children: error.inner_errors?.map((child, index) =>
            adaptQueryError(child, `${id}/${index}`),
        ),
    };
}
