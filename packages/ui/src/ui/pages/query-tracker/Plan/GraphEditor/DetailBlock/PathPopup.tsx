import React, {type FC} from 'react';
import cn from 'bem-cn-lite';
import {ClipboardButton, Flex, Text} from '@gravity-ui/uikit';
import Link from '../../../../../containers/Link/Link';
import {getPlanTableLink} from '../../services/tables';
import format from '../../../../../common/hammer/format';
import './PathPopup.scss';
import {MetaTable} from '@ytsaurus/components';

const b = cn('yt-detail-path');

type Props = {
    tablePath?: string;
};

export const PathPopup: FC<Props> = ({tablePath}) => {
    const parsed = getPlanTableLink(tablePath);
    if (!parsed) {
        return null;
    }

    return (
        <MetaTable
            legacyGroupSpacing
            className={b()}
            items={[
                {
                    key: 'Cluster',
                    value: <Text>{format.ReadableField(parsed.cluster)}</Text>,
                },
                {
                    key: 'Path',
                    value: (
                        <Flex gap={1} alignItems="center">
                            <Link url={parsed.url} target="_blank">
                                {parsed.path}
                            </Link>
                            <ClipboardButton text={parsed.path} />
                        </Flex>
                    ),
                },
            ]}
        />
    );
};
