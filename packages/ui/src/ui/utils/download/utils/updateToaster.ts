import {type ReactNode} from 'react';

import {type YTError} from '../../../types';
import {toaster} from '../../toaster';
import {showErrorPopup} from '../../utils';

import i18n from '../i18n';

const TOAST_HIDE_TIMEOUT = 5000;

export type DownloadState =
    {status: 'loading' | 'success'; error?: never} | {status: 'failure'; error: YTError};

type DownloadToastContentRenderer = (state: DownloadState) => ReactNode;

export type DownloadToastOptions = Partial<{
    renderContent: DownloadToastContentRenderer;
    loadingTitle: string;
    successTitle: string;
    errorTitle: string;
}>;

export const updateToaster = (
    name: string,
    state: DownloadState,
    options: DownloadToastOptions,
): void => {
    const {status, error} = state;
    const {loadingTitle, successTitle, errorTitle, renderContent} = options;
    const content = renderContent?.(state);

    if (status === 'loading') {
        toaster.add({
            title: loadingTitle ?? i18n('title_downloading'),
            name,
            theme: 'info',
            content,
            autoHiding: false,
        });
    }

    if (status === 'success') {
        toaster.update(name, {
            title: successTitle ?? i18n('title_success'),
            theme: 'success',
            content,
            autoHiding: TOAST_HIDE_TIMEOUT,
        });
    }

    if (status === 'failure') {
        toaster.update(name, {
            title: errorTitle ?? i18n('title_failure'),
            theme: 'danger',
            content,
            autoHiding: false,
            actions: [
                {
                    label: i18n('action_show-details'),
                    onClick: () => showErrorPopup(error, {hideOopsMsg: true}),
                },
            ],
        });
    }
};
