import React, {type FC} from 'react';
import {Button, Icon, Tooltip} from '@gravity-ui/uikit';
import AiIcon from '../../../assets/img/svg/icons/ai-chat-icon.svg';
import AiOutlineIcon from '../../../assets/img/svg/icons/ai-chat-outline.svg';
import i18n from './i18n';
import {useChatToggle} from './useChatToggle';

type Props = {
    compact?: boolean;
};

export const ChatToggleButton: FC<Props> = ({compact}) => {
    const {isConfigured, toggle} = useChatToggle();

    if (!isConfigured) {
        return null;
    }

    return (
        <Tooltip content={i18n('context_tooltip')}>
            <Button
                view={compact ? 'flat-secondary' : 'outlined-utility'}
                size={compact ? 'm' : 'l'}
                onClick={toggle}
                aria-label={i18n('action_button')}
            >
                <Icon data={compact ? AiOutlineIcon : AiIcon} size={16} />
                {!compact && i18n('action_button')}
            </Button>
        </Tooltip>
    );
};
