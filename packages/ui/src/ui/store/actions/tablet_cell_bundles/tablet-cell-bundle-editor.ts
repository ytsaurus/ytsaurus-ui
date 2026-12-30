import {type TabletBundleResponse} from '../../../utils/components/tablet-cells/types';
import {type ThunkAction} from 'redux-thunk';

import map_ from 'lodash/map';

import {getBatchError} from '../../../../shared/utils/error';
import i18n from './i18n';

import hammer from '../../../common/hammer';
import {
    TABLETS_BUNDLES_EDITOR_LOAD_FAILURE,
    TABLETS_BUNDLES_EDITOR_LOAD_REQUREST,
    TABLETS_BUNDLES_EDITOR_LOAD_SUCCESS,
    TABLETS_BUNDLES_EDITOR_PARTIAL,
} from '../../../constants/tablets';
import {YTApiId, ytApiV3Id} from '../../../rum/rum-wrap-api';
import {type RootState} from '../../../store/reducers';
import {
    type BundleControllerInstanceDetails,
    type TabletCellBundleEditorAction,
} from '../../../store/reducers/tablet_cell_bundles/tablet-cell-bundle-editor';
import {fetchTabletsBundles} from '../../../store/actions/tablet_cell_bundles';
import {wrapApiPromiseByToaster} from '../../../utils/utils';
import {prepareAttributes, prepareSetCommandForBatch} from '../../../utils/cypress-attributes';
// @ts-ignore
import yt from '@ytsaurus/javascript-wrapper/lib/yt';
import {
    selectTabletsBundles,
    selectTabletsDefaultMemoryConfiguration,
} from '../../../store/selectors/tablet_cell_bundles';
import {type OrchidBundlesData} from '../../../store/reducers/tablet_cell_bundles';
import {type BatchSubRequest} from '../../../../shared/yt-types';

type InstanceAttributes = {
    bundle_controller_annotations?: {nanny_service?: string};
    statistics?: {
        memory?: {tablet_static?: BundleControllerInstanceDetails['tablet_static_memory']};
    };
};

type TabletCellBundleEditorThunkAction = ThunkAction<
    any,
    RootState,
    any,
    TabletCellBundleEditorAction
>;

export function fetchTabletCellBundleEditor(bundleName: string): TabletCellBundleEditorThunkAction {
    return (dispatch, getState) => {
        const state = getState();
        dispatch({type: TABLETS_BUNDLES_EDITOR_LOAD_REQUREST, data: {bundleName}});

        const bundles = selectTabletsBundles(state);
        const toEdit = bundles.find(({bundle}) => bundle === bundleName);
        if (!toEdit) {
            return Promise.resolve();
        }
        const defaultReservedMemoryLimit = selectTabletsDefaultMemoryConfiguration(state);

        const requests: Array<BatchSubRequest> = [
            {
                command: 'get',
                parameters: {
                    path: `//sys/tablet_cell_bundles/${bundleName}`,
                    attributes: [
                        'resource_usage',
                        'resource_limits',
                        'options',
                        'abc',
                        'folder_id',
                        'zone',
                        'enable_bundle_controller',
                    ],
                },
            },
        ];

        if (toEdit.enable_bundle_controller) {
            requests.push({
                command: 'get',
                parameters: {
                    path: `//sys/bundle_controller/orchid/bundle_controller/state/bundles/${bundleName}`,
                },
            });
        }

        return wrapApiPromiseByToaster(
            ytApiV3Id
                .executeBatch<[TabletBundleResponse] | [TabletBundleResponse, OrchidBundlesData]>(
                    YTApiId.tabletCellBundlesEditData,
                    {requests},
                )
                .then((results) => {
                    const bundleControllerIsUnavailable =
                        toEdit.enable_bundle_controller &&
                        results[1]?.error?.code === yt.codes.NODE_DOES_NOT_EXIST;
                    const error = getBatchError(
                        bundleControllerIsUnavailable ? [results[0]] : results,
                        i18n('alert_get-bundle-edit-data-error'),
                    );

                    if (error) {
                        throw error;
                    }
                    return results;
                }),
            {
                toasterName: 'edit-bundle-data',
                skipSuccessToast: true,
                errorContent: i18n('alert_load-bundle-details-error'),
            },
        )
            .then((results) => {
                const [{output: data}, {output: bundleControllerData} = {output: undefined}] =
                    results;

                let bundleData = toEdit;

                if (
                    !toEdit.bundle_controller_target_config?.memory_limits.reserved &&
                    defaultReservedMemoryLimit
                ) {
                    bundleData = {
                        ...toEdit,
                        bundle_controller_target_config: {
                            ...toEdit.bundle_controller_target_config!,
                            memory_limits: {
                                ...toEdit.bundle_controller_target_config?.memory_limits,
                                reserved: defaultReservedMemoryLimit,
                            },
                        },
                    };
                }

                dispatch({
                    type: TABLETS_BUNDLES_EDITOR_LOAD_SUCCESS,
                    data: {
                        bundleData,
                        data,
                        bundleControllerData,
                    },
                });

                const nannyService = '/bundle_controller_annotations/nanny_service';
                const instances = [
                    ...map_(bundleControllerData?.allocated_tablet_nodes, (_, address) => ({
                        address,
                        path: `//sys/cluster_nodes/${address}/@`,
                        attributes: prepareAttributes([
                            nannyService,
                            '/statistics/memory/tablet_static',
                        ]),
                    })),
                    ...map_(bundleControllerData?.allocated_rpc_proxies, (_, address) => ({
                        address,
                        path: `//sys/rpc_proxies/${address}/@`,
                        attributes: prepareAttributes([nannyService]),
                    })),
                ];
                const instanceDetailsMap: Record<string, BundleControllerInstanceDetails> = {};
                if (!instances.length) {
                    dispatch({type: TABLETS_BUNDLES_EDITOR_PARTIAL, data: {instanceDetailsMap}});
                    return;
                }

                wrapApiPromiseByToaster(
                    ytApiV3Id.executeBatch<InstanceAttributes[]>(
                        YTApiId.tabletCellBundlesInstancesDetails,
                        {
                            requests: instances.map(({path, attributes}) => ({
                                command: 'get',
                                parameters: {path, attributes},
                            })),
                        },
                    ),
                    {
                        toasterName: 'bundle-controller-tablet-static-memory',
                        skipSuccessToast: true,
                        errorContent: i18n('alert_load-tablet-static-memory-error'),
                    },
                ).then((nodesResults) => {
                    nodesResults.forEach(({output, error}, index) => {
                        if (error || !output) {
                            return;
                        }
                        instanceDetailsMap[instances[index].address] = {
                            nanny_service: output.bundle_controller_annotations?.nanny_service,
                            tablet_static_memory: output.statistics?.memory?.tablet_static,
                        };
                    });
                    dispatch({type: TABLETS_BUNDLES_EDITOR_PARTIAL, data: {instanceDetailsMap}});
                });
            })
            .catch((e: any) => {
                dispatch({
                    type: TABLETS_BUNDLES_EDITOR_LOAD_FAILURE,
                    data: e,
                });
                return Promise.reject(e);
            });
    };
}

export function showTabletCellBundleEditor(bundle: string): TabletCellBundleEditorThunkAction {
    return (dispatch) => {
        dispatch(fetchTabletCellBundleEditor(bundle)).then(() => {
            dispatch({type: TABLETS_BUNDLES_EDITOR_PARTIAL, data: {visibleEditor: true}});
        });
    };
}

export function hideTabletCellBundleEditor(): TabletCellBundleEditorThunkAction {
    return (dispatch) => {
        dispatch({
            type: TABLETS_BUNDLES_EDITOR_PARTIAL,
            data: {bundleName: undefined, loaded: true, visibleEditor: false},
        });
    };
}

export type BundleResourceType = 'tablet_count' | 'tablet_static_memory';

export function setBundleQuota(params: {
    bundleName: string;
    resourceType: BundleResourceType;
    limit: number;
}): TabletCellBundleEditorThunkAction {
    return (dispatch) => {
        const {bundleName, resourceType, limit} = params;

        const resource = hammer.format['Readable'](resourceType);

        return wrapApiPromiseByToaster(
            yt.v3.set(
                {
                    path: `//sys/tablet_cell_bundles/${bundleName}/@resource_limits/${resourceType}`,
                },
                limit,
            ),
            {
                toasterName: `edit_bundle_${bundleName}`,
                successContent: i18n('alert_set-quota-limit-success', {resource}),
                errorContent: i18n('alert_set-quota-limit-error', {resource}),
            },
        ).then(() => {
            dispatch(showTabletCellBundleEditor(bundleName));
        });
    };
}

export function setBundleEditorController(params: {
    bundleName: string;
    data: Record<string, unknown>;
}): TabletCellBundleEditorThunkAction {
    return (dispatch) => {
        const {bundleName, data} = params;

        const bundlePath = `//sys/tablet_cell_bundles/${bundleName}`;

        const requests = map_(data, (value, path) =>
            prepareSetCommandForBatch(`${bundlePath}/${path}`, value),
        );

        return wrapApiPromiseByToaster(
            ytApiV3Id.executeBatch(YTApiId.tabletCellBundlesSetAttrs, {
                requests,
            } as any),
            {
                toasterName: `edit_bundle_${bundleName}`,
                successContent: i18n('alert_set-bundle-edit-data-success'),
                batchType: 'v3',
                errorTitle: i18n('alert_set-bundle-edit-data-error'),
            },
        ).then(() => {
            dispatch(fetchTabletsBundles());
        });
    };
}

export interface EditBundleParams {
    attributes: {
        abc?: {
            id: number;
            slug: string;
        };
    };
    options: {
        changelog_account?: string;
        snapshot_account?: string;
    };
}

export function setBunndleAttributes(
    bundle: string,
    attrs: Partial<EditBundleParams>,
): TabletCellBundleEditorThunkAction {
    return (dispatch) => {
        const {attributes, options} = attrs;

        const bundlePath = `//sys/tablet_cell_bundles/${bundle}`;

        return wrapApiPromiseByToaster(
            ytApiV3Id.executeBatch(YTApiId.tabletCellBundlesSetAttrs, {
                requests: [
                    ...map_(attributes, (v, key) =>
                        prepareSetCommandForBatch(`${bundlePath}/@${key}`, v),
                    ),
                    ...map_(options, (v, key) =>
                        prepareSetCommandForBatch(`${bundlePath}/@options/${key}`, v),
                    ),
                ],
            } as any),
            {
                toasterName: `update-bundle_${bundle}`,
                successContent: i18n('alert_bundle-updated-success', {bundle}),
                batchType: 'v3',
                errorTitle: i18n('alert_edit-bundle-error'),
            },
        ).then(() => {
            dispatch(showTabletCellBundleEditor(bundle));
        });
    };
}
