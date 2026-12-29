import React from 'react';
import {type ThunkAction} from 'redux-thunk';

import map_ from 'lodash/map';
import reduce_ from 'lodash/reduce';

import {type RootState} from '../../../../store/reducers';
import {type RemoteCopyModalStateAction} from '../../../../store/reducers/navigation/modals/remote-copy-modal';
import {REMOTE_COPY_MODAL_PARTIAL} from '../../../../constants/navigation/modals';
import {type RemoteCopyParams} from '../../../../../@types/types';
import axios from 'axios';
import Link from '../../../../containers/Link/Link';
import {ytApiV3} from '../../../../rum/rum-wrap-api';
import {showErrorPopup, wrapApiPromiseByToaster} from '../../../../utils/utils';
import {type YTError} from '../../../../types';
import {type WithAttrs} from '../../../../utils/cypress-attributes';
import {ClickableText} from '../../../../components/ClickableText/ClickableText';
import {toaster} from '../../../../utils/toaster';
import i18n from './i18n';

type RemoteCopyThunkAction = ThunkAction<any, RootState, any, RemoteCopyModalStateAction>;

export function showRemoteCopyModal(paths: Array<string>): RemoteCopyThunkAction {
    return (dispatch) => {
        const requests = map_(paths, (path) => {
            return {
                command: 'get' as const,
                parameters: {
                    path,
                    attributes: ['compression_codec', 'erasure_codec'],
                },
            };
        });

        return wrapApiPromiseByToaster(
            ytApiV3.executeBatch<WithAttrs<{compression_codec?: string; erasure_codec?: string}>[]>(
                {
                    requests,
                },
            ),
            {
                toasterName: 'remoteCopyAttributes',
                skipSuccessToast: true,
                errorContent(e: YTError) {
                    return (
                        <span>
                            {i18n('alert_failed-to-load-attributes')}
                            <ClickableText onClick={() => showErrorPopup(e)}>
                                {i18n('action_details')}
                            </ClickableText>
                        </span>
                    );
                },
                errorTitle: i18n('alert_failed-to-load-attributes'),
                batchType: 'v3',
            },
        )
            .then((results) => {
                const attributesMap = reduce_(
                    paths,
                    (acc, path, index) => {
                        acc[path] = results[index]?.output?.$attributes;
                        return acc;
                    },
                    {} as Record<string, unknown>,
                );
                dispatch({
                    type: REMOTE_COPY_MODAL_PARTIAL,
                    data: {paths, showModal: true, error: undefined, attributesMap},
                });
            })
            .catch((error) => {
                dispatch({type: REMOTE_COPY_MODAL_PARTIAL, data: {paths, showModal: true, error}});
            });
    };
}

export function hideRemoteCopyModal(): RemoteCopyThunkAction {
    return (dispatch) => {
        dispatch({type: REMOTE_COPY_MODAL_PARTIAL, data: {showModal: false}});
    };
}

export function remoteCopy(params: RemoteCopyParams): RemoteCopyThunkAction {
    return (dispatch) => {
        return axios.post<string>('/api/remote-copy', params).then(({data: id}) => {
            dispatch(hideRemoteCopyModal());
            const {dstCluster} = params;

            toaster.add({
                theme: 'success',
                name: 'remoteCopyStarted',
                autoHiding: 500000,
                title: i18n('title_remote-copy'),
                content: (
                    <span>
                        <Link url={`/${dstCluster}/operations/${id}`}>{id}</Link>{' '}
                        {i18n('alert_operation-started')}
                    </span>
                ),
            });
        });
    };
}
