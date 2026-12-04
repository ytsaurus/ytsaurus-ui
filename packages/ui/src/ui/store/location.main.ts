import {AccountsTab} from '../constants/accounts/accounts';
import {Tab as ComponentsTab} from '../constants/components/main';
import {Page} from '../constants/index';
import {Tab as OperationTab} from '../constants/operations/detail';
import {SchedulingExtraTabs, SchedulingTab} from '../constants/scheduling';

import {
    clustersMenuParams,
    getClustersMenuPreparedState,
} from './reducers/clusters-menu/url-mapping';

import {
    getNavigationParams,
    getNavigationPreparedState,
} from '../store/reducers/navigation/url-mapping';

import {getNodesPreparedState, nodesParams} from './reducers/components/nodes/url-mapping';
import {
    getProxiesPreparedState,
    proxiesParams,
} from './reducers/components/proxies/proxies/url-mapping';
import {
    getVersionsV2PreparedState,
    versionsV2Params,
} from './reducers/components/versions/url-mapping_v2';

import {getJobsPreparedState, jobsParams} from './reducers/operations/jobs/url-mapping';
import {getListPreparedState, listParams} from './reducers/operations/list/url-mapping';
import {
    getStatisticsPreparedState,
    statisticsParams,
} from './reducers/operations/statistics/url-mapping';

import {
    accountAclParams,
    accountMonitorParams,
    accountOnlyParams,
    accountUsageParams,
    accountsParams,
    getAccountOnlyPreparedState,
    getAccountsAclState,
    getAccountsPreparedState,
    getAccountsUsageState,
} from './reducers/accounts/accounts/url-mapping';

import {prometheusDashboardParams} from './reducers/prometheusDashboard/url-mapping';

import {dashboardParams, getDashboardPreparedState} from './reducers/dashboard/url-mapping';

import {getGlobalPreparedState, globalParams} from './reducers/url-mapping';

import {getGroupsPreparedState, groupsPageParams} from '../store/reducers/groups/url-mapping';

import {getUsersPreparedState, usersPageParams} from '../store/reducers/users/url-mapping';

import {
    getPathViewerPreparedState,
    pathViewerParams,
} from '../store/reducers/path-viewer/url-mapping';

import {getTabletPreparedState, tabletParams} from '../store/reducers/tablet/url-mapping';

import {
    schedulingAclParams,
    schedulingMonitoringParams,
    schedulingOverviewParams,
    schedulingParams,
} from '../store/reducers/scheduling/url-mapping';
import {getSystemPreparedState, systemParams} from '../store/reducers/system/url-mapping';
import {
    bundlesPrometheusParams,
    selectTabletsBundlesAclPreparedState,
    selectTabletsBundlesInstancesPreparedState,
    selectTabletsBundlesPreparedState,
    selectTabletsBundlesProxiesPreparedState,
    selectTabletsCellsPreparedState,
    tabletsAllBundlesParams,
    tabletsBundlesAclParams,
    tabletsBundlesInstancesParams,
    tabletsBundlesParams,
    tabletsBundlesProxiesParams,
    tabletsTabletCellsParams,
} from './reducers/tablet_cell_bundles/url-mapping';

import {TabletsTab} from '../constants/tablets';
import {
    chaosAllBundlesParams,
    chaosBundlesMonitoringParams,
    chaosBundlesParams,
    chaosCellsParams,
    getChaosBundlesPreparedState,
    getChaosCellsPreparedState,
} from './reducers/chaos_cell_bundles/url-mapping';
import {draftQueryParameters, getDraftQueryParameters} from './reducers/query-tracker/url_mapping';

import {getCliqueListParams, getCliqueListPreparedState} from './reducers/cliques/url-mapping';

import {type PathParameters} from '../store/location';

import {CliquePageTab} from '../constants/clique-page';

import {
    flowComputationMonitorParams,
    flowComputationParams,
    flowComputationStateParams,
    flowComputationsParams,
    flowGraphParams,
    flowParams,
    flowPartitionParams,
    flowStateParams,
    flowWorkerMonitorParams,
    flowWorkerParams,
    flowWorkersParams,
} from './reducers/flow/url-mapping';

import {FlowTab} from './reducers/flow/filters';

// prettier-ignore
export const getMainLocations = (): Array<[string, PathParameters]> => [
    ['/', [clustersMenuParams, getClustersMenuPreparedState]],
    [`/*/${Page.NAVIGATION}`, [getNavigationParams(), getNavigationPreparedState]],

    [
        `/*/${Page.COMPONENTS}/${ComponentsTab.VERSIONS}`,
        [versionsV2Params, getVersionsV2PreparedState],
    ],
    [`/*/${Page.COMPONENTS}/${ComponentsTab.NODES}`, [nodesParams, getNodesPreparedState]],
    [
        `/*/${Page.COMPONENTS}/${ComponentsTab.HTTP_PROXIES}`,
        [proxiesParams, getProxiesPreparedState],
    ],
    [
        `/*/${Page.COMPONENTS}/${ComponentsTab.RPC_PROXIES}`,
        [proxiesParams, getProxiesPreparedState],
    ],
    [
        `/*/${Page.COMPONENTS}/${ComponentsTab.CYPRESS_PROXIES}`,
        [proxiesParams, getProxiesPreparedState],
    ],
    [`/*/${Page.OPERATIONS}`, [listParams, getListPreparedState]],
    [
        `/*/${Page.OPERATIONS}/*/${OperationTab.STATISTICS}`,
        [statisticsParams, getStatisticsPreparedState],
    ],
    [`/*/${Page.OPERATIONS}/*/${OperationTab.JOBS}`, [jobsParams, getJobsPreparedState]],
    [`/*/${Page.OPERATIONS}/*/${OperationTab.JOBS_MONITOR}`, [prometheusDashboardParams]],

    [`/*/${Page.ACCOUNTS}/${AccountsTab.GENERAL}`, [accountsParams, getAccountsPreparedState]],
    [`/*/${Page.ACCOUNTS}/${AccountsTab.USAGE}`, [accountUsageParams, getAccountsUsageState]],
    [`/*/${Page.ACCOUNTS}/${AccountsTab.ACL}`, [accountAclParams, getAccountsAclState]],
    [`/*/${Page.ACCOUNTS}/${AccountsTab.MONITOR}`, [accountMonitorParams]],
    [`/*/${Page.ACCOUNTS}/*`, [accountOnlyParams, getAccountOnlyPreparedState]],
    [`/*/${Page.ACCOUNTS}`, [accountOnlyParams, getAccountOnlyPreparedState]],

    [`/*/${Page.CHYT}`, [getCliqueListParams('chyt'), (state, params) => getCliqueListPreparedState(state, params, 'chyt')]],
    [`/*/${Page.DQ}`, [getCliqueListParams('dq'), (state, params) => getCliqueListPreparedState(state, params, 'dq')]],
    [`/*/${Page.CHYT}/*/${CliquePageTab.MONITORING}`, [prometheusDashboardParams]],
    [`/*/${Page.DQ}/*/${CliquePageTab.MONITORING}`, [prometheusDashboardParams]],

    [`/*/${Page.DASHBOARD}`, [dashboardParams, getDashboardPreparedState]],

    [`/*/${Page.PATH_VIEWER}`, [pathViewerParams, getPathViewerPreparedState]],

    [`/*/${Page.TABLET}/*`, [tabletParams, getTabletPreparedState]],

    [`/*/${Page.USERS}/*`, [usersPageParams, getUsersPreparedState]],

    [`/*/${Page.GROUPS}/*`, [groupsPageParams, getGroupsPreparedState]],

    [`/*/${Page.SCHEDULING}/${SchedulingTab.OVERVIEW}`, [schedulingOverviewParams]],
    [`/*/${Page.SCHEDULING}/details`, [schedulingOverviewParams]],
    [`/*/${Page.SCHEDULING}/${SchedulingTab.ACL}`, [schedulingAclParams]],
    [`/*/${Page.SCHEDULING}`, [schedulingParams]],
    [`/*/${Page.SCHEDULING}/*`, [schedulingParams]],
    [`/*/${Page.SCHEDULING}/monitoring`, [schedulingMonitoringParams]],
    [`/*/${Page.SCHEDULING}/${SchedulingExtraTabs.PROMETHEUS_DASHBOARD}`, [schedulingMonitoringParams]],

    [`/*/${Page.SYSTEM}`, [systemParams, getSystemPreparedState]],
    [`/*/${Page.SYSTEM}/monitoring`, [prometheusDashboardParams]],

    [
        `/*/${Page.TABLET_CELL_BUNDLES}/${TabletsTab.TABLET_CELLS}`,
        [tabletsTabletCellsParams, selectTabletsCellsPreparedState],
    ],

    [
        `/*/${Page.TABLET_CELL_BUNDLES}/${TabletsTab.INSTANCES}`,
        [tabletsBundlesInstancesParams, selectTabletsBundlesInstancesPreparedState],
    ],

    [
        `/*/${Page.TABLET_CELL_BUNDLES}/${TabletsTab.PROXIES}`,
        [tabletsBundlesProxiesParams, selectTabletsBundlesProxiesPreparedState],
    ],

    [
        `/*/${Page.TABLET_CELL_BUNDLES}/${TabletsTab.ACL}`,
        [tabletsBundlesAclParams, selectTabletsBundlesAclPreparedState],
    ],

    [`/*/${Page.TABLET_CELL_BUNDLES}`, [tabletsAllBundlesParams, selectTabletsBundlesPreparedState]],
    [`/*/${Page.TABLET_CELL_BUNDLES}/monitor`, [bundlesPrometheusParams]],
    [`/*/${Page.TABLET_CELL_BUNDLES}/*`, [tabletsBundlesParams, selectTabletsBundlesPreparedState]],

    [
        `/*/${Page.CHAOS_CELL_BUNDLES}/${TabletsTab.CHAOS_CELLS}`,
        [chaosCellsParams, getChaosCellsPreparedState],
    ],
    [`/*/${Page.CHAOS_CELL_BUNDLES}/monitor`, [chaosBundlesMonitoringParams]],
    [`/*/${Page.CHAOS_CELL_BUNDLES}`, [chaosAllBundlesParams, getChaosBundlesPreparedState]],
    [`/*/${Page.CHAOS_CELL_BUNDLES}/*`, [chaosBundlesParams, getChaosBundlesPreparedState]],
    [`/*/${Page.QUERIES}/*`, [draftQueryParameters, getDraftQueryParameters]],

    [`/*/${Page.FLOWS}/${FlowTab.GRAPH}`, [flowGraphParams]],
    [`/*/${Page.FLOWS}/${FlowTab.COMPUTATIONS}`, [flowComputationsParams]],
    [`/*/${Page.FLOWS}/${FlowTab.COMPUTATIONS}/*`, [flowComputationParams]],
    [`/*/${Page.FLOWS}/${FlowTab.COMPUTATIONS}/*/details`, [flowComputationParams]],
    [`/*/${Page.FLOWS}/${FlowTab.COMPUTATIONS}/*/distribution`, [flowComputationParams]],
    [`/*/${Page.FLOWS}/${FlowTab.COMPUTATIONS}/*/state`, [flowComputationStateParams]],
    [`/*/${Page.FLOWS}/${FlowTab.COMPUTATIONS}/*/monitor`, [flowComputationMonitorParams]],
    [`/*/${Page.FLOWS}/${FlowTab.COMPUTATIONS}/*/partition/*`, [flowPartitionParams]],
    [`/*/${Page.FLOWS}/${FlowTab.WORKERS}`, [flowWorkersParams]],
    [`/*/${Page.FLOWS}/${FlowTab.WORKERS}/*/details`, [flowWorkerParams]],
    [`/*/${Page.FLOWS}/${FlowTab.WORKERS}/*/monitor`, [flowWorkerMonitorParams]],

    [`/*/${Page.FLOWS}/state`, [flowStateParams]],
    [`/*/${Page.FLOWS}/*`, [flowParams]],

    ['global', [globalParams, getGlobalPreparedState]],
]
