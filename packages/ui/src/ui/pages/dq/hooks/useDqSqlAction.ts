import {useCallback, useEffect, useState} from 'react';
import CancelHelper from '../../../utils/cancel-helper';
import {useDispatch} from '../../../store/redux-hooks';
import {useClusterFromLocation} from '../../../hooks/use-cluster';
import {createDqQueryDraft} from '../../../store/actions/cliques/dq/query';

export function useDqSqlAction(openWidget: () => void) {
    const cluster = useClusterFromLocation();
    const dispatch = useDispatch();
    const [cancelHelper] = useState(() => new CancelHelper());
    useEffect(() => () => cancelHelper.removeAllRequests(), [cancelHelper, cluster]);
    return useCallback(
        (alias: string) => {
            dispatch(createDqQueryDraft(cluster, alias, cancelHelper.removeAllAndSave))
                .then(openWidget)
                .catch(() => undefined);
        },
        [dispatch, openWidget, cancelHelper, cluster],
    );
}
