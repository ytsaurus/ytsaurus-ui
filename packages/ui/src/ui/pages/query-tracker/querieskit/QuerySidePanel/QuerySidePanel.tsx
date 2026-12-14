import React, {type PropsWithChildren} from 'react';
import {Button, Flex, Icon, Text} from '@gravity-ui/uikit';
import Xmark from '@gravity-ui/icons/svgs/xmark.svg';
import cn from 'bem-cn-lite';

import i18n from '../../QueryEditor/QueryEditorView/i18n';
import './QuerySidePanel.scss';

const block = cn('yt-query-side-panel');

type Props = PropsWithChildren<{
    id: string;
    title: string;
    onClose: () => void;
}>;

export const QuerySidePanel = ({id, title, onClose, children}: Props) => {
    return (
        <div role="region" id={id} className={block()} aria-label={title}>
            <Flex alignItems="center" justifyContent="space-between" className={block('header')}>
                <Text variant="subheader-1">{title}</Text>
                <Button view="flat-secondary" aria-label={i18n('action_close')} onClick={onClose}>
                    <Icon data={Xmark} size={16} />
                </Button>
            </Flex>
            <div className={block('content')}>{children}</div>
        </div>
    );
};
