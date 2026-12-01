import type {ThunkAction} from 'redux-thunk';
import type {AnyAction} from 'redux';

import type {RootState} from '../../reducers';
import {selectCurrentUserName} from '../../selectors/global/username';
import {type DashboardConfig, updateDashboard} from '../../../utils/query-tracker/dashboardConfig';
import {saveQueryAnnotations} from './queryAnnotations';

type SaveQueryDashboardParams = {
    queryId: string;
    resultIndex: number;
    config: DashboardConfig;
};

export function saveQueryDashboardConfig({
    queryId,
    resultIndex,
    config,
}: SaveQueryDashboardParams): ThunkAction<Promise<void>, RootState, unknown, AnyAction> {
    return (dispatch, getState) => {
        const user = selectCurrentUserName(getState());

        return dispatch(
            saveQueryAnnotations(queryId, (query) => {
                if (query.user !== user) {
                    throw new Error('Only the query author can save chart settings');
                }

                return {
                    dashboardChartsConfig: updateDashboard(
                        query.annotations?.dashboardChartsConfig,
                        resultIndex,
                        config,
                    ),
                };
            }),
        );
    };
}
