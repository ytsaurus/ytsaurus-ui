import React, {type ReactNode} from 'react';
import {Text} from '@gravity-ui/uikit';

import {DownloadShortInfo} from '../DownloadShortInfo/DownloadShortInfo';
import i18n from '../i18n';

import {type DownloadState} from './updateToaster';

type DownloadInfo = {
    startTime: number;
    endTime: number | undefined;
    filename?: string;
};

export const renderDefaultToastContent = (
    {status, error}: DownloadState,
    downloadInfo: DownloadInfo,
): ReactNode => {
    const {startTime, endTime, filename} = downloadInfo;

    if (status === 'failure') {
        return <Text>{error.message || i18n('alert_failed-to-download')}</Text>;
    }

    return <DownloadShortInfo startTime={startTime} endTime={endTime} filename={filename} />;
};
