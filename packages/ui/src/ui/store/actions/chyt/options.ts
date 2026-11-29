import {selectCliqueFamily} from '../../selectors/chyt/family';
import {selectChytCurrentAlias} from '../../selectors/chyt';
import {cliqueDispatch, createCliqueLoader, getCliqueApi} from './family';
import {type ThunkAction} from 'redux-thunk';

import {isCancelled} from '../../../utils/cancel-helper';
import {wrapApiPromiseByToaster} from '../../../utils/utils';
import {type ChytCliqueOptionsAction} from '../../reducers/chyt/options';
import {type RootState} from '../../reducers';
import {selectCluster} from '../../selectors/global';
import {selectIsAdmin} from '../../selectors/global/is-developer';

import {CHYT_OPTIONS} from '../../../constants/chyt-page';
import {chytCliqueLoad} from './clique';
import {chytLoadCliqueSpeclet} from './speclet';

type OptionsThunkAction = ThunkAction<Promise<void>, RootState, unknown, ChytCliqueOptionsAction>;

const beginLoad = createCliqueLoader();

export function chytLoadCliqueOptions(
    alias: string,
    showTooltipError?: boolean,
): OptionsThunkAction {
    return (dispatch, getState) => {
        const family = selectCliqueFamily(getState());
        const api = getCliqueApi(family);
        const dispatchFamily = cliqueDispatch<ChytCliqueOptionsAction>(dispatch, family);
        const state = getState();
        const cluster = selectCluster(state);
        const isAdmin = selectIsAdmin(state);
        const request = beginLoad(getState);
        dispatchFamily({type: CHYT_OPTIONS.REQUEST, data: {dataAlias: alias}});

        return wrapApiPromiseByToaster(
            api(
                'describe_options',
                cluster,
                {alias},
                {
                    isAdmin,
                    cancelToken: request.cancelToken,
                    skipErrorToast: true,
                },
            ),
            {
                toasterName: 'chytLoadCliqueOptions_' + alias,
                skipSuccessToast: true,
                skipErrorToast: !showTooltipError,
            },
        )
            .then((data) => {
                if (!request.isCurrent()) {
                    return;
                }
                dispatchFamily({
                    type: CHYT_OPTIONS.SUCCESS,
                    data: {data: data.result, dataAlias: alias},
                });
            })
            .catch((error) => {
                if (request.isCurrent() && !isCancelled(error)) {
                    dispatchFamily({type: CHYT_OPTIONS.FAILURE, data: {error}});
                }
            });
    };
}

export function chytEditOptions(
    alias: string,
    options: Record<string, unknown>,
): OptionsThunkAction {
    return (dispatch, getState) => {
        const family = selectCliqueFamily(getState());
        const api = getCliqueApi(family);
        const state = getState();
        const cluster = selectCluster(state);
        const isAdmin = selectIsAdmin(state);

        const options_to_remove: Array<string> = [];
        const options_to_set: typeof options = {};

        Object.keys(options).forEach((k) => {
            const key = k;
            if (options[key] === undefined) {
                options_to_remove.push(key);
            } else {
                options_to_set[key] = options[key];
            }
        });

        return api(
            'edit_options',
            cluster,
            {alias, options_to_set, options_to_remove},
            {isAdmin},
        ).then(() => {
            if (
                selectCliqueFamily(getState()) !== family ||
                selectCluster(getState()) !== cluster ||
                selectChytCurrentAlias(getState()) !== alias
            ) {
                return;
            }
            dispatch(chytLoadCliqueOptions(alias));
            dispatch(chytCliqueLoad(alias));
            dispatch(chytLoadCliqueSpeclet(alias));
        });
    };
}
