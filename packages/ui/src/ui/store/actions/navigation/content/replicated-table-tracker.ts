import {type ThunkAction} from 'redux-thunk';

import {YTApiId, ytApiV3Id, ytApiV4Id} from '../../../../rum/rum-wrap-api';
import {type RootState} from '../../../reducers';
import {type NavigationAction} from '../../../reducers/navigation/navigation';
import {updateView} from '..';
import i18n from './i18n';

export function updateEnableReplicatedTableTracker({
    path,
    type,
    value,
}: {
    path: string;
    type: string;
    value?: boolean;
}): ThunkAction<Promise<void>, RootState, unknown, NavigationAction> {
    return (dispatch) => {
        if (type === 'chaos_replicated_table') {
            const attrPath = path + '/@replication_card_id';
            return ytApiV3Id
                .get<string>(YTApiId.getReplicationCardId, {path: attrPath})
                .then((replication_card_id) => {
                    if (!replication_card_id) {
                        return Promise.reject({
                            message: i18n('alert_replication-card-id-empty'),
                            attributes: {path: attrPath},
                        });
                    }
                    return ytApiV4Id
                        .alterReplicationCard(YTApiId.alterReplicationCard, {
                            replication_card_id,
                            enable_replicated_table_tracker: Boolean(value),
                        })
                        .then(() => {
                            dispatch(updateView());
                        });
                });
        }

        return ytApiV3Id
            .set(
                YTApiId.setEnableReplicatedTableTracker,
                {path: path + '/@replicated_table_options/enable_replicated_table_tracker'},
                value,
            )
            .then(() => {
                dispatch(updateView());
            });
    };
}
