import {type ThunkAction} from 'redux-thunk';

import CancelHelper, {isCancelled} from '../../../utils/cancel-helper';
import {wrapApiPromiseByToaster} from '../../../utils/utils';
import {type ChytCliqueOptionsAction} from '../../reducers/cliques/options';
import {type RootState} from '../../reducers';
import {selectCluster} from '../../selectors/global';
import {selectIsAdmin} from '../../selectors/global/is-developer';
import {
    type StrawberryListAttributes,
    type StrawberryListResponseItem,
    chytApiAction,
} from '../../../utils/strawberryControllerApi';
import {CHYT_OPTIONS} from '../../../constants/clique-page';
import {chytCliqueLoad} from './clique';
import {chytLoadCliqueSpeclet} from './speclet';

type OptionsThunkAction = ThunkAction<Promise<void>, RootState, unknown, ChytCliqueOptionsAction>;

const cancelHelper = new CancelHelper();

export function chytLoadCliqueOptions(
    alias: string,
    showTooltipError?: boolean,
): OptionsThunkAction {
    return (dispatch, getState) => {
        const state = getState();
        const cluster = selectCluster(state);
        const isAdmin = selectIsAdmin(state);
        dispatch({type: CHYT_OPTIONS.REQUEST, data: {dataAlias: alias}});

        return wrapApiPromiseByToaster(
            chytApiAction(
                'describe_options',
                cluster,
                {alias},
                {
                    isAdmin,
                    cancelToken: cancelHelper.removeAllAndGenerateNextToken(),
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
                dispatch({type: CHYT_OPTIONS.SUCCESS, data: {data: data.result, dataAlias: alias}});
            })
            .catch((error) => {
                if (!isCancelled(error)) {
                    dispatch({type: CHYT_OPTIONS.FAILURE, data: {error}});
                }
            });
    };
}

export function chytEditOptions(
    alias: string,
    options: Required<StrawberryListResponseItem>['$attributes'],
): OptionsThunkAction {
    return (dispatch, getState) => {
        const state = getState();
        const cluster = selectCluster(state);
        const isAdmin = selectIsAdmin(state);

        const options_to_remove: Array<StrawberryListAttributes> = [];
        const options_to_set: typeof options = {};

        Object.keys(options).forEach((k) => {
            const key = k as StrawberryListAttributes;
            if (options[key] === undefined) {
                options_to_remove.push(key);
            } else {
                options_to_set[key] = options[key] as any;
            }
        });

        return chytApiAction(
            'edit_options',
            cluster,
            {alias, options_to_set, options_to_remove},
            {isAdmin},
        ).then(() => {
            dispatch(chytLoadCliqueOptions(alias));
            dispatch(chytCliqueLoad(alias));
            dispatch(chytLoadCliqueSpeclet(alias));
        });
    };
}
