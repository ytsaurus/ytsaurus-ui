import {type TreeResources} from '../../reducers/scheduling/scheduling';
import {type ThunkAction} from 'redux-thunk';

import {USE_CACHE} from '../../../../shared/constants/yt-api';

import ypath from '../../../common/thor/ypath';

import {forEachYTError} from '../../../utils/errors';
import {
    prepareCompletedUsage,
    prepareIntermediateUsage,
} from '../../../utils/operations/tabs/details/data-flow';
import {prepareSpecification} from '../../../utils/operations/tabs/details/specification/specification';
import {prepareOperationEvents} from '../../../utils/operations/tabs/details/events/events';
import {prepareRuntime} from '../../../utils/operations/tabs/details/runtime';
import {prepareAlerts} from '../../../utils/operations/tabs/details/alerts';
import {prepareError} from '../../../utils/operations/tabs/details/error';

import {
    GET_OPERATION,
    LOAD_RESOURCE_USAGE,
    OPERATION_DETAIL_PARTIAL,
} from '../../../constants/operations/detail';
import {DetailedOperationSelector} from '../../../pages/operations/selectors';
import {checkUserTransaction, prepareActions} from '../../../utils/operations/detail';
import {prepareAttributes} from '../../../utils';
import {showErrorPopup, wrapApiPromiseByToaster} from '../../../utils/utils';
import {isOperationId} from '../../../utils/operations/list';
import {YTErrors} from '../../../rum/constants';
import {YTApiId, ytApiV3Id} from '../../../rum/rum-wrap-api';
import {getJobsMonitoringDescriptors} from '../../../store/actions/operations/jobs-monitor';

import {selectCluster} from '../../../store/selectors/global';
import {type RootState} from './../../../store/reducers';
import {type OperationDetailActionType} from '../../reducers/operations/detail';
import {toaster} from '../../../utils/toaster';
import {isFinalState} from '../../../pages/operations/OperationDetail/tabs/JobsTimeline/helpers/isFinalState';
import i18n from './i18n';
import {loadOperationAttributes} from './helpers/loadOperationAttributes';
import {type OperationSpecPatchItem} from '../../../utils/operations/specification-patch';
import {patchOperationSpec as patchOperationSpecMutation} from './helpers/patchOperationSpec';

export function patchOperationSpec(
    id: string,
    patches: OperationSpecPatchItem[],
): ThunkAction<Promise<void>, RootState, unknown, OperationDetailActionType> {
    return async (dispatch) => {
        await patchOperationSpecMutation(id, patches);
        return dispatch(getOperation(id));
    };
}

function loadIntermediateResourceUsage(
    operation: unknown,
    onLoadComplete: () => void,
): ThunkAction<Promise<void>, RootState, unknown, OperationDetailActionType> {
    return async (dispatch) => {
        const outputTransaction = ypath.get(operation, '/@output_transaction_id');

        if (outputTransaction && outputTransaction !== '0-0-0-0') {
            dispatch({type: LOAD_RESOURCE_USAGE.REQUEST});

            return ytApiV3Id
                .get(YTApiId.operationIntermediateResourceUsage, {
                    path: '#' + outputTransaction + '/@resource_usage',
                })
                .then((resources) => {
                    onLoadComplete();

                    const intermediateResources = prepareIntermediateUsage(operation, resources);

                    dispatch({
                        type: LOAD_RESOURCE_USAGE.SUCCESS,
                        data: {resources, intermediateResources},
                    });
                })
                .catch(() => {
                    onLoadComplete();
                    dispatch({type: LOAD_RESOURCE_USAGE.FAILURE});
                });
        } else {
            onLoadComplete();
            dispatch({type: LOAD_RESOURCE_USAGE.CANCELLED});
        }
    };
}

export function updateOperation(
    id: string,
): ThunkAction<Promise<void>, RootState, unknown, OperationDetailActionType> {
    return (dispatch, getState) => {
        const state = getState();
        const {$value: operationId, state: operationState} = state.operations.detail.operation;

        if (id === operationId && isFinalState(operationState)) {
            return Promise.resolve();
        }

        return dispatch(getOperation(id));
    };
}

export function getOperation(
    id: string,
): ThunkAction<Promise<void>, RootState, unknown, OperationDetailActionType> {
    return (dispatch, getState) => {
        const isAlias = !isOperationId(id);

        dispatch({type: GET_OPERATION.REQUEST, data: {isAlias, id}});

        return loadOperationAttributes(id, isAlias)
            .then(checkUserTransaction)
            .then(([operationAttributes, userTransactionAlive]) => {
                const preparedAttributes = prepareAttributes(operationAttributes);
                const operation = new DetailedOperationSelector(
                    preparedAttributes,
                    operationAttributes,
                );

                const dispatchOperationSuccess = () => {
                    const actions = prepareActions(operation);

                    const specification = prepareSpecification(operation, userTransactionAlive);
                    const alerts = prepareAlerts(ypath.getValue(operation, '/@alerts'));
                    const alert_events = ypath.getValue(operation, '/@alert_events');
                    const error = prepareError(operation);
                    const runtime = prepareRuntime(operation);
                    const events = prepareOperationEvents(operation);
                    const resources = prepareCompletedUsage(operation);

                    if (error?.error) {
                        forEachYTError([error.error], (item) => {
                            const attributes = ypath.getValue(item, '/attributes');
                            const job_id = ypath.getValue(attributes, '/job_id');

                            const dst = attributes.$value ?? attributes;
                            if ('string' === typeof job_id) {
                                const cluster = selectCluster(getState());
                                Object.assign(dst, {
                                    job_id: {
                                        $attributes: {
                                            _type_tag: 'url',
                                        },
                                        $value: {
                                            href: `${window.location.origin}/${cluster}/job/${id}/${job_id}`,
                                            text: job_id,
                                        },
                                    },
                                });
                            }
                        });
                    }

                    const details = {
                        specification,
                        alerts,
                        alert_events,
                        error,
                        runtime,
                        events,
                        resources,
                    };

                    dispatch({
                        type: GET_OPERATION.SUCCESS,
                        data: {operation, actions, details},
                    });

                    dispatch(getJobsMonitoringDescriptors(id));
                    dispatch(loadOperationPoolTreeConfigs(operation));
                };

                if (operation.inIntermediateState()) {
                    dispatch(loadIntermediateResourceUsage(operation, dispatchOperationSuccess));
                } else {
                    dispatchOperationSuccess();
                }
            })
            .catch((error) => {
                const {operations} = getState();
                const isFirstLoading = !operations.detail.loaded;

                if (error.code !== YTErrors.CANCELLED) {
                    if (!isFirstLoading) {
                        toaster.add({
                            name: 'get operation',
                            autoHiding: false,
                            theme: 'danger',
                            title: i18n('alert_load-operation-error'),
                            content: error.message,
                            actions: [
                                {label: i18n('action_view'), onClick: () => showErrorPopup(error)},
                            ],
                        });
                    }

                    dispatch({
                        type: GET_OPERATION.FAILURE,
                        data: {
                            message: i18n('alert_load-operation-message', {id}),
                            details: error,
                        },
                    });
                }
            });
    };
}

export function loadOperationPoolTreeConfigs({
    pools,
}: DetailedOperationSelector): ThunkAction<
    Promise<void>,
    RootState,
    unknown,
    OperationDetailActionType
> {
    return async (dispatch) => {
        const treeNames = pools?.map((i) => i.tree);

        const resources = await ytApiV3Id.executeBatch<
            Array<'cpu' | 'gpu' | 'user_slots' | 'memory'>
        >(YTApiId.operationTreeConfigs, {
            requests: treeNames.map((item) => ({
                command: 'get',
                parameters: {
                    path: `//sys/pool_trees/${item}/@config/main_resource`,
                    ...USE_CACHE(),
                },
            })),
        });

        const limits = await wrapApiPromiseByToaster(
            ytApiV3Id.executeBatch<Record<string, number>[]>(YTApiId.operationTreeConfigs, {
                requests: treeNames.map((item) => ({
                    command: 'get',
                    parameters: {
                        path: `//sys/scheduler/orchid/scheduler/pool_trees/${item}/pools/<Root>/resource_limits`,
                        ...USE_CACHE(),
                    },
                })),
            }),
            {
                toasterName: 'operationTreeConfigs',
                skipSuccessToast: true,
                batchType: 'v3' as const,
                errorTitle: i18n('alert_load-tree-limits-error'),
            },
        );

        const configs = await wrapApiPromiseByToaster(
            ytApiV3Id.executeBatch<NonNullable<TreeResources['config']>[]>(
                YTApiId.operationTreeConfigs,
                {
                    requests: treeNames.map((item) => ({
                        command: 'get',
                        parameters: {path: `//sys/pool_trees/${item}/@config`, ...USE_CACHE()},
                    })),
                },
            ),
            {
                toasterName: 'operationTreeConfigs',
                skipSuccessToast: true,
                batchType: 'v3' as const,
                errorTitle: i18n('alert_load-tree-configs-error'),
            },
        );

        dispatch({
            type: OPERATION_DETAIL_PARTIAL,
            data: {
                treeConfigs: configs.map((item, index) => {
                    return {
                        tree: treeNames[index],
                        config: {
                            ...item.output,
                            resource_limits: limits[index].output,
                            main_resource: resources[index].output || 'cpu',
                        },
                    };
                }),
            },
        });
    };
}
