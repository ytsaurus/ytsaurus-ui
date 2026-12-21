import {type ThunkAction} from 'redux-thunk';
import {QueryEngine} from '../../../../../shared/constants/engines';
import {type SaveCancellationCb, YTApiId, ytApiV4Id} from '../../../../rum/rum-wrap-api';
import {wrapApiPromiseByToaster} from '../../../../utils/utils';
import {type RootState} from '../../../reducers';
import {getClusterConfigByName, getClusterProxy} from '../../../selectors/global';
import {updateQueryDraft} from '../../query-tracker/query';

export function createDqQueryDraft(
    cluster: string,
    alias: string,
    cancellation: SaveCancellationCb,
): ThunkAction<Promise<void>, RootState, unknown, ReturnType<typeof updateQueryDraft>> {
    return (dispatch) =>
        wrapApiPromiseByToaster(
            ytApiV4Id.get<string>(YTApiId.dqQueryClusterName, {
                setup: {proxy: getClusterProxy(getClusterConfigByName(cluster))},
                parameters: {path: '//sys/@cluster_name'},
                cancellation,
            }),
            {toasterName: 'dqQueryCluster', skipSuccessToast: true},
        ).then(({value}) => {
            dispatch(
                updateQueryDraft({
                    engine: QueryEngine.YQL,
                    query: `PRAGMA DqEngine="force";\nPRAGMA dq.Clique=${JSON.stringify(`${value}.${alias}`)};\nSELECT 1;`,
                    settings: {cluster: value},
                }),
            );
        });
}
