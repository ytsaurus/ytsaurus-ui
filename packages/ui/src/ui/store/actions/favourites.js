import {getMetrics} from '../../common/utils/metrics';

import find_ from 'lodash/find';

import {
    selectAccountsNS,
    selectBundlesNS,
    selectCliqueNS,
    selectClusterNS,
    selectGetSetting,
} from '../../store/selectors/settings';
import {NAMESPACES, SettingName} from '../../../shared/constants/settings';
import {createNestedNS} from '../../../shared/utils/settings';
import {reloadSetting, setSetting} from '../../store/actions/settings';

import {selectActiveAccount} from '../../store/selectors/accounts/accounts';
import {selectTabletsActiveBundle} from '../selectors/tablet_cell_bundles';

const LAST_VISITED_BUFFER_SIZE = 15;

export function accountsTrackVisit(account) {
    return (dispatch, getState) => {
        const activeAccount = selectActiveAccount(getState());
        if (account === activeAccount) {
            return undefined;
        }

        const parentNS = selectAccountsNS(getState());
        return dispatch(trackLastVisited(account, parentNS));
    };
}

export function navigationTrackVisit(path) {
    return (dispatch, getState) => {
        const parentNS = selectClusterNS(getState());
        return dispatch(trackLastVisited(path, parentNS));
    };
}

export function bundlesTrackVisit(bundle) {
    return (dispatch, getState) => {
        const state = getState();
        const activeBundle = selectTabletsActiveBundle(state);
        if (!bundle || bundle === activeBundle) {
            return undefined;
        }
        const parentNS = selectBundlesNS(state);
        return dispatch(trackLastVisited(bundle, parentNS));
    };
}

function trackLastVisited(value, parentNS, settingName = SettingName.LOCAL.LAST_VISITED) {
    return (dispatch, getState) => {
        return dispatch(reloadSetting(settingName, parentNS)).then(() => {
            const state = getState();
            const current = selectGetSetting(state)(settingName, parentNS) || [];
            const currentPathItem = {path: value, count: 1};

            return dispatch(
                setSetting(
                    settingName,
                    parentNS,
                    current
                        .reduce(
                            (updated, item) => {
                                if (item.path === value) {
                                    currentPathItem.count += item.count;
                                } else {
                                    updated.push(item);
                                }

                                return updated;
                            },
                            [currentPathItem],
                        )
                        .slice(0, LAST_VISITED_BUFFER_SIZE),
                ),
            );
        });
    };
}

export function accountsToggleFavourite(account) {
    getMetrics().countEvent('accounts_toggle-favourites');

    return (dispatch, getState) => {
        const parentNS = selectAccountsNS(getState());
        return dispatch(toggleFavourite(account, parentNS));
    };
}

export function cliqueToggleFavourite(family, clique) {
    getMetrics().countEvent(`${family}_toggle-favourites`);

    return (dispatch, getState) => {
        const cliqueNS = selectCliqueNS(getState(), family);
        return dispatch(toggleFavourite(clique, cliqueNS));
    };
}

export function navigationToggleFavourite(path, cluster) {
    getMetrics().countEvent('navigation_toggle-favourites');

    return (dispatch) => {
        if (!cluster) {
            return undefined;
        }

        const parentNS = createNestedNS(cluster, NAMESPACES.LOCAL);
        return dispatch(toggleFavourite(path, parentNS));
    };
}

export function bundlesToggleFavourite(bundle) {
    getMetrics().countEvent('accounts_toggle-favourites');

    return (dispatch, getState) => {
        const parentNS = selectBundlesNS(getState());
        return dispatch(toggleFavourite(bundle, parentNS));
    };
}

export function toggleFavourite(value, parentNS, settingName = SettingName.LOCAL.FAVOURITES) {
    return (dispatch, getState) => {
        return dispatch(reloadSetting(settingName, parentNS)).then(() => {
            const state = getState();
            const current = [...(selectGetSetting(state)(settingName, parentNS) || [])];
            const currentPathItem = {path: value};

            const entry = find_(current, currentPathItem);

            if (entry) {
                current.splice(current.indexOf(entry), 1);
            } else {
                current.push(currentPathItem);
            }

            return dispatch(setSetting(settingName, parentNS, current));
        });
    };
}
