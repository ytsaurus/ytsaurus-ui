import React, {useEffect, useState} from 'react';
import b from 'bem-cn-lite';
import {MetaTable} from '@ytsaurus/components';

import format from '../../../common/hammer/format';

import i18n from '../i18n';

const block = b('download-short-info');

type Props = {
    startTime: number;
    endTime?: number;
    filename?: string;
};

export const DownloadShortInfo = ({startTime, endTime, filename}: Props) => {
    const [time, setTime] = useState(startTime);
    const isDownloading = endTime === undefined;

    useEffect(() => {
        if (!isDownloading) {
            return;
        }

        const interval = setInterval(() => {
            setTime(Date.now());
        }, 1000);

        return () => {
            clearInterval(interval);
        };
    }, [isDownloading]);

    const duration = format.TimeDuration((endTime ?? time) - startTime);

    return (
        <MetaTable
            className={block()}
            items={[
                {
                    key: 'filename',
                    label: i18n('field_filename'),
                    value: filename,
                    visible: Boolean(filename),
                },
                {
                    key: 'duration',
                    label: i18n('field_duration'),
                    value: duration,
                },
            ]}
        />
    );
};
