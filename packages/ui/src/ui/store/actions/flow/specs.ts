import {type ThunkAction} from 'redux-thunk';

import {
    type FlowDynamicSpecSchema,
    type FlowExecuteTypes,
    type Int64,
} from '../../../../shared/yt-types';

import {type YTError, type YTErrorRaw} from '../../../../@types/types';
import {type SaveCancellationCb, ytApiV4} from '../../../rum/rum-wrap-api';
import ypath from '../../../common/thor/ypath';
import unipika from '../../../common/thor/unipika';
import {type RootState} from '../../../store/reducers';
import CancelHelper, {isCancelled} from '../../../utils/cancel-helper';
import {decodeDynamicSpecText} from '../../../utils/flow/dynamic-spec';
import {forEachYTError} from '../../../utils/errors';
import {
    type FlowDynamicSpecView,
    type FlowSpecState,
    dynamicSpecActions,
    staticSpecActions,
} from '../../../store/reducers/flow/specs';
import {
    selectFlowDynamicSpecPath,
    selectFlowDynamicSpecSupportedFeatures,
    selectFlowDynamicSpecView,
    selectFlowStaticSpecPath,
} from '../../../store/selectors/flow/specs';

const cancelHelper = new CancelHelper();
export const cancelFlowSpecRequests = cancelHelper.removeAllRequests;

type AsyncAction<R = void> = ThunkAction<R, RootState, unknown, any>;

export function loadFlowStaticSpec(pipeline_path: string): AsyncAction {
    return (dispatch) => {
        dispatch(staticSpecActions.onRequest({pipeline_path}));
        return ytApiV4
            .getPipelineSpec({
                parameters: {pipeline_path, output_format: 'web_json'},
                cancellation: cancelHelper.removeAllAndSave,
            })
            .then(
                (data: FlowSpecState['data']) => {
                    dispatch(staticSpecActions.onSuccess({data}));
                },
                (error: any) => {
                    if (!isCancelled(error)) {
                        dispatch(staticSpecActions.onError({error}));
                    }
                },
            );
    };
}

export function updateFlowStaticSpec(
    {
        data,
        path,
    }: {
        data: FlowSpecState['data'];
        path: string;
    },
    {force}: {force?: boolean},
): AsyncAction<Promise<void>> {
    return (dispatch, getState) => {
        return ytApiV4
            .setPipelineSpec(
                {pipeline_path: path, expected_version: data?.version, force},
                data?.spec,
            )
            .then(() => {
                const pipeline_path = selectFlowStaticSpecPath(getState());
                if (pipeline_path && pipeline_path === path) {
                    dispatch(loadFlowStaticSpec(path));
                }
            });
    };
}

export function loadFlowDynamicSpec(
    pipeline_path: string,
    view: FlowDynamicSpecView = 'effective',
): AsyncAction {
    return async (dispatch) => {
        cancelHelper.removeAllRequests();
        const parameters = {pipeline_path, output_format: 'web_json' as const};
        dispatch(dynamicSpecActions.onRequest({pipeline_path, view}));
        try {
            let supported_features: string[] = [];
            try {
                supported_features = await ytApiV4.flowExecute<'get-supported-features'>({
                    parameters: {...parameters, flow_command: 'get-supported-features'},
                    data: {},
                    cancellation: cancelHelper.saveCancelToken,
                });
            } catch (error: unknown) {
                if (isCancelled(error)) {
                    return;
                }
                let unsupported = false;
                forEachYTError([error as YTErrorRaw], (inner) => {
                    const message = ypath.getValue(inner.message);
                    if (
                        typeof message === 'string' &&
                        /^No such command: get-supported-features[.,]/.test(message)
                    ) {
                        unsupported = true;
                    }
                });
                if (!unsupported) {
                    throw error;
                }
            }
            if (!supported_features.includes('dynamic_spec_patches')) {
                const data = await ytApiV4.getPipelineDynamicSpec({
                    parameters,
                    cancellation: cancelHelper.saveCancelToken,
                });
                dispatch(dynamicSpecActions.onSuccess({data, supported_features}));
                return;
            }
            const data =
                view === 'patches' || view === 'history'
                    ? await ytApiV4.flowExecute<'get-pipeline-dynamic-spec-patches'>({
                          parameters: {
                              ...parameters,
                              flow_command: 'get-pipeline-dynamic-spec-patches',
                          },
                          data: view === 'history' ? {canceled: true} : {},
                          cancellation: cancelHelper.saveCancelToken,
                      })
                    : await ytApiV4.flowExecute<'get-pipeline-dynamic-spec'>({
                          parameters: {...parameters, flow_command: 'get-pipeline-dynamic-spec'},
                          data: {view, ...(view === 'effective' ? {blame: true} : {})},
                          cancellation: cancelHelper.saveCancelToken,
                      });
            dispatch(
                dynamicSpecActions.onSuccess({
                    supported_features,
                    data: {
                        version: data.version,
                        spec: 'spec' in data ? data.spec : undefined,
                        ...('blame' in data && data.blame
                            ? {
                                  blame: Object.fromEntries(
                                      Object.entries(data.blame).map(([path, source]) => [
                                          path,
                                          {
                                              ...source,
                                              comment:
                                                  source.comment === undefined
                                                      ? undefined
                                                      : decodeDynamicSpecText(source.comment),
                                          },
                                      ]),
                                  ),
                              }
                            : {}),
                        ...('patches' in data
                            ? {
                                  patches: data.patches.map((patch) => ({
                                      ...patch,
                                      ...(patch.owner
                                          ? {owner: decodeDynamicSpecText(patch.owner)}
                                          : {}),
                                      comment:
                                          patch.comment === undefined
                                              ? undefined
                                              : decodeDynamicSpecText(patch.comment),
                                  })),
                              }
                            : {}),
                    },
                }),
            );
        } catch (error: unknown) {
            if (!isCancelled(error)) {
                dispatch(dynamicSpecActions.onError({error: error as YTError}));
            }
        }
    };
}

export function updateFlowDynamicSpec({
    data,
    path,
}: {
    data: FlowSpecState['data'];
    path: string;
}): AsyncAction<Promise<void>> {
    return (dispatch, getState) => {
        return ytApiV4
            .setPipelineDynamicSpec(
                {pipeline_path: path, expected_version: data?.version},
                data?.spec,
            )
            .then(() => {
                const pipline_path = selectFlowDynamicSpecPath(getState());
                if (path === pipline_path) {
                    dispatch(loadFlowDynamicSpec(path));
                }
            });
    };
}

export type FlowDynamicSpecEditDraft = {
    data: NonNullable<FlowSpecState['data']>;
    createPatch: boolean;
    schema?: FlowDynamicSpecSchema;
};

export function loadPatchEditorSchema(path: string, cancellation?: SaveCancellationCb) {
    return ytApiV4
        .flowExecute<'get-pipeline-dynamic-spec-schema'>({
            parameters: {
                pipeline_path: path,
                flow_command: 'get-pipeline-dynamic-spec-schema',
                output_format: 'json',
            },
            data: {},
            cancellation,
        })
        .catch(() => undefined);
}

export function loadFlowDynamicSpecForEdit(
    path: string,
    cancellation: SaveCancellationCb,
): AsyncAction<Promise<FlowDynamicSpecEditDraft>> {
    return async (_dispatch, getState) => {
        const features = selectFlowDynamicSpecSupportedFeatures(getState()) ?? [];
        const createPatch = features.includes('dynamic_spec_patches');
        const dataRequest = createPatch
            ? ytApiV4.flowExecute<'get-pipeline-dynamic-spec'>({
                  parameters: {
                      pipeline_path: path,
                      output_format: 'web_json',
                      flow_command: 'get-pipeline-dynamic-spec',
                  },
                  data: {view: 'effective'},
                  cancellation,
              })
            : ytApiV4.getPipelineDynamicSpec({
                  parameters: {pipeline_path: path, output_format: 'web_json'},
                  cancellation,
              });
        const schemaRequest = features.includes('dynamic_spec_schema')
            ? loadPatchEditorSchema(path, cancellation)
            : undefined;
        const [data, schema] = await Promise.all([dataRequest, schemaRequest]);
        return {
            data,
            createPatch,
            schema,
        };
    };
}

export function loadPatchNotificationSettings(path: string) {
    return ytApiV4.flowExecute<'get-pipeline-patch-notifications'>({
        parameters: {
            pipeline_path: path,
            flow_command: 'get-pipeline-patch-notifications',
            output_format: 'web_json',
        },
        data: {},
    });
}

export function loadPatchCancellationPreview(path: string, patch: Int64, version: Int64) {
    return ytApiV4.flowExecute<'preview-cancel-pipeline-dynamic-spec-patch'>({
        parameters: {
            pipeline_path: path,
            flow_command: 'preview-cancel-pipeline-dynamic-spec-patch',
            input_format: 'json',
            output_format: 'web_json',
        },
        data: {
            patch: {$type: 'int64', $value: String(ypath.getValue(patch))},
            expected_version: {$type: 'int64', $value: String(ypath.getValue(version))},
        },
    });
}

export type DynamicSpecMutationCommand =
    | 'set-pipeline-patch-notifications'
    | 'restore-pipeline-dynamic-spec-patch'
    | 'cancel-pipeline-dynamic-spec-patch'
    | 'reset-pipeline-dynamic-spec'
    | 'patch-pipeline-dynamic-spec';

export type DynamicSpecMutation = {
    [Command in DynamicSpecMutationCommand]: {
        path: string;
        command: Command;
        body: FlowExecuteTypes[Command]['BodyType']['body'];
    };
}[DynamicSpecMutationCommand];

export function mutateFlowDynamicSpec({
    path,
    command,
    body,
}: DynamicSpecMutation): AsyncAction<Promise<void>> {
    return async (dispatch, getState) => {
        try {
            await ytApiV4.flowExecute<DynamicSpecMutationCommand>({
                parameters: {
                    pipeline_path: path,
                    flow_command: command,
                    input_format: {$value: 'json', $attributes: {encode_utf8: true}},
                    output_format: 'web_json',
                },
                data: {
                    ...body,
                    ...('owner' in body && body.owner
                        ? {owner: unipika.utils.utf8.encode(body.owner)}
                        : {}),
                    ...('comment' in body && body.comment
                        ? {comment: unipika.utils.utf8.encode(body.comment)}
                        : {}),
                    expected_version: {
                        $type: 'int64',
                        $value: String(ypath.getValue(body.expected_version)),
                    },
                    ...('patch' in body && body.patch !== undefined
                        ? {patch: {$type: 'int64', $value: String(ypath.getValue(body.patch))}}
                        : {}),
                },
            });
        } finally {
            if (path === selectFlowDynamicSpecPath(getState())) {
                dispatch(loadFlowDynamicSpec(path, selectFlowDynamicSpecView(getState())));
            }
        }
    };
}
