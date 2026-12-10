import {type OptionsGroup} from '../../../containers/Dialog/df-dialog-utils';
import {selectCliqueOptionsData} from '../../selectors/cliques/options';
import {type CliqueFamily} from '../../../utils/strawberryControllerApi';
import {getCliqueApi} from '../../../utils/strawberryControllerApi';
import {cliqueDispatch} from './family';
import {type ThunkAction} from 'redux-thunk';

import CancelHelper, {isCancelled} from '../../../utils/cancel-helper';
import {wrapApiPromiseByToaster} from '../../../utils/utils';
import {type CliqueOptionsAction} from '../../reducers/cliques/options';
import {type RootState} from '../../reducers';
import {selectCluster} from '../../selectors/global';
import {selectIsAdmin} from '../../selectors/global/is-developer';

import {CLIQUE_OPTIONS} from '../../../constants/clique-page';
import {cliqueLoad} from './clique';
import {cliqueLoadCliqueSpeclet} from './speclet';
import {makeDqOptionChanges, makeDqOptionGroups} from './dq/options';

type OptionsThunkAction = ThunkAction<Promise<void>, RootState, unknown, CliqueOptionsAction>;

const cancelHelpers: Record<CliqueFamily, CancelHelper> = {
    chyt: new CancelHelper(),
    dq: new CancelHelper(),
};

type CliqueOptionsAdapter = {
    prepareOptions: (groups: OptionsGroup[], speclet: unknown) => Promise<OptionsGroup[]>;
    prepareOptionChanges: (
        changes: Record<string, unknown>,
        initialOptions: OptionsGroup[],
    ) => Promise<Record<string, unknown>>;
};

const optionAdapters: Partial<Record<CliqueFamily, CliqueOptionsAdapter>> = {
    dq: {
        async prepareOptions(groups, speclet) {
            return makeDqOptionGroups(groups, speclet);
        },
        async prepareOptionChanges(changes, initialOptions) {
            return makeDqOptionChanges(changes, initialOptions);
        },
    },
};

export function cliqueLoadCliqueOptions(
    family: CliqueFamily,
    alias: string,
    showTooltipError?: boolean,
): OptionsThunkAction {
    return (dispatch, getState) => {
        const cancelHelper = cancelHelpers[family];
        const api = getCliqueApi(family);
        const dispatchFamily = cliqueDispatch<CliqueOptionsAction>(dispatch, family);
        const state = getState();
        const cluster = selectCluster(state);
        const isAdmin = selectIsAdmin(state);
        dispatchFamily({type: CLIQUE_OPTIONS.REQUEST, data: {dataAlias: alias}});

        const cancelToken = cancelHelper.removeAllAndGenerateNextToken();
        return wrapApiPromiseByToaster(
            api(
                'describe_options',
                cluster,
                {alias},
                {
                    isAdmin,
                    cancelToken,
                    skipErrorToast: true,
                },
            ).then(async (data) => {
                const prepareOptions = optionAdapters[family]?.prepareOptions;
                if (!prepareOptions) {
                    return data;
                }

                const speclet = await api(
                    'get_speclet',
                    cluster,
                    {alias},
                    {isAdmin, cancelToken, skipErrorToast: true},
                );
                return {
                    ...data,
                    result: await cancelHelper.wrap(prepareOptions(data.result, speclet.result)),
                };
            }),
            {
                toasterName: `${family}LoadCliqueOptions_` + alias,
                skipSuccessToast: true,
                skipErrorToast: !showTooltipError,
            },
        )
            .then((data) => {
                dispatchFamily({
                    type: CLIQUE_OPTIONS.SUCCESS,
                    data: {data: data.result, dataAlias: alias},
                });
            })
            .catch((error) => {
                if (!isCancelled(error)) {
                    dispatchFamily({type: CLIQUE_OPTIONS.FAILURE, data: {error}});
                }
            });
    };
}

export function cliqueEditOptions(
    family: CliqueFamily,
    alias: string,
    changes: Record<string, unknown>,
): OptionsThunkAction {
    return async (dispatch, getState) => {
        const api = getCliqueApi(family);
        const state = getState();
        const cluster = selectCluster(state);
        const isAdmin = selectIsAdmin(state);

        const prepareOptionChanges = optionAdapters[family]?.prepareOptionChanges;
        const options = prepareOptionChanges
            ? await prepareOptionChanges(changes, selectCliqueOptionsData(state, family) ?? [])
            : changes;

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
            dispatch(cliqueLoadCliqueOptions(family, alias));
            dispatch(cliqueLoad(family, alias));
            dispatch(cliqueLoadCliqueSpeclet(family, alias));
        });
    };
}
