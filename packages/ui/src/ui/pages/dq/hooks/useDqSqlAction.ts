import React from 'react';
import {useDispatch} from '../../../store/redux-hooks';
import {useClusterFromLocation} from '../../../hooks/use-cluster';
import {updateQueryDraft} from '../../../store/actions/query-tracker/query';
import {QueryEngine} from '../../../../shared/constants/engines';
import {YTApiId, ytApiV4Id} from '../../../rum/rum-wrap-api';
import {wrapApiPromiseByToaster} from '../../../utils/utils';

export function useDqSqlAction(openWidget: () => void) {
    const cluster = useClusterFromLocation();
    const dispatch = useDispatch();
    const requestId = React.useRef(0);
    React.useEffect(
        () => () => {
            ++requestId.current;
        },
        [cluster],
    );
    return React.useCallback(
        (alias: string) => {
            const id = ++requestId.current;
            wrapApiPromiseByToaster(
                ytApiV4Id.get<string>(YTApiId.dqQueryClusterName, {path: '//sys/@cluster_name'}),
                {toasterName: 'dqQueryCluster', skipSuccessToast: true},
            )
                .then(({value}) => {
                    if (id !== requestId.current) {
                        return;
                    }
                    dispatch(
                        updateQueryDraft({
                            engine: QueryEngine.YQL,
                            query: `PRAGMA DqEngine="force";\nPRAGMA dq.Clique=${JSON.stringify(`${value}.${alias}`)};\nSELECT 1;`,
                            settings: {cluster: value},
                        }),
                    );
                    openWidget();
                })
                .catch(() => undefined);
        },
        [dispatch, openWidget],
    );
}
