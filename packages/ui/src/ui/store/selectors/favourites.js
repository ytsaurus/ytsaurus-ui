import find_ from 'lodash/find';
import sortBy_ from 'lodash/sortBy';

import {createSelector} from 'reselect';

import {
    selectAccountsNS,
    selectBundlesNS,
    selectChaosBundlesNS,
    selectCliqueNS,
    selectClusterNS,
    selectGetSetting,
    selectSchedulingNS,
} from '../../store/selectors/settings';
import {SettingName} from '../../../shared/constants/settings';
import {selectActiveAccount} from '../../store/selectors/accounts/accounts';
import {selectPool, selectTree} from '../../store/selectors/scheduling/scheduling';
import {selectTabletsActiveBundle} from './tablet_cell_bundles';
import {selectChaosActiveBundle} from './chaos_cell_bundles';
import {selectCliqueCurrentAlias} from './cliques';
import {selectCliqueGetSetting} from './cliques/family';

//************* Selectors for Accounts *****************

export const selectFavouriteAccounts = createSelector(
    [selectGetSetting, selectAccountsNS],
    prepareFavourites,
);

export const selectLastVisitedAccounts = createSelector(
    [selectGetSetting, selectAccountsNS],
    prepareLastVisited,
);

export const selectPopularAccounts = createSelector([selectLastVisitedAccounts], preparePopulars);

export const selectIsActiveAccountInFavourites = createSelector(
    [selectActiveAccount, selectFavouriteAccounts],
    prepareIsInFavourites,
);

export const selectFavouriteCliques = createSelector(
    [selectCliqueGetSetting, selectCliqueNS],
    prepareFavourites,
);

export const selectLastVisitedCliques = createSelector(
    [selectCliqueGetSetting, selectCliqueNS],
    prepareLastVisited,
);

export const selectPopularCliques = createSelector([selectLastVisitedCliques], preparePopulars);

export const selectIsActiveCliqueInFavourites = createSelector(
    [selectCliqueCurrentAlias, selectFavouriteCliques],
    prepareIsInFavourites,
);

//************* Selectors for Navigation *****************

export const selectFavouritePaths = createSelector(
    [selectGetSetting, selectClusterNS],
    prepareFavourites,
);

export const selectLastVisitedPaths = createSelector(
    [selectGetSetting, selectClusterNS],
    prepareLastVisited,
);

export const selectPopularPaths = createSelector([selectLastVisitedPaths], preparePopulars);

//************* Selectors for Scheduling *****************

export const selectFavouritePools = createSelector(
    [selectGetSetting, selectSchedulingNS],
    prepareFavourites,
);

export const selectIsActivePoolInFavourites = createSelector(
    [selectPool, selectTree, selectFavouritePools],
    prepareIsPoolInFavourites,
);

//************* Selectors for Bundles *****************

export const selectFavouriteBundles = createSelector(
    [selectGetSetting, selectBundlesNS],
    prepareFavourites,
);

export const selectIsActiveBundleInFavourites = createSelector(
    [selectTabletsActiveBundle, selectFavouriteBundles],
    prepareIsInFavourites,
);

// ************ Selectors for Chaos bundles ***********

export const selectFavouriteChaosBundles = createSelector(
    [selectGetSetting, selectChaosBundlesNS],
    prepareFavourites,
);

export const selectIsActiveChaosBundleInFavourites = createSelector(
    [selectChaosActiveBundle, selectFavouriteChaosBundles],
    prepareIsInFavourites,
);

//********************** Helpers *************************

function prepareFavourites(getSetting, parentNS) {
    const items = getSetting(SettingName.LOCAL.FAVOURITES, parentNS);
    return sortBy_(items, 'path');
}

function prepareLastVisited(settingGetter, parentNS) {
    return settingGetter(SettingName.LOCAL.LAST_VISITED, parentNS) || [];
}

function preparePopulars(lastVisited) {
    return sortBy_(lastVisited, (entry) => -entry.count);
}

function prepareIsInFavourites(value, favourites) {
    return Boolean(find_(favourites, ({path}) => path === value));
}

function prepareIsPoolInFavourites(pool, tree, favourites) {
    return Boolean(find_(favourites, ({path}) => path === `${pool}[${tree}]`));
}
