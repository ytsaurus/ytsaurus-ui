import React from 'react';
import {useDispatch} from '../../../store/redux-hooks';
import {useClusterFromLocation} from '../../../hooks/use-cluster';
import {updateQueryDraft} from '../../../store/actions/query-tracker/query';
import {QueryEngine} from '../../../../shared/constants/engines';
import UIFactory from '../../../UIFactory';

export function useChytSqlAction(openWidget: () => void) {
    const cluster = useClusterFromLocation();
    const dispatch = useDispatch();
    return React.useCallback(
        (alias: string) => {
            if (UIFactory.onChytAliasSqlClick) {
                UIFactory.onChytAliasSqlClick({alias, cluster});
                return;
            }
            setTimeout(() => {
                dispatch(
                    updateQueryDraft({
                        engine: QueryEngine.CHYT,
                        query: 'SELECT 1;',
                        settings: {cluster, clique: alias},
                    }),
                );
            }, 500);
            openWidget();
        },
        [cluster, dispatch, openWidget],
    );
}
