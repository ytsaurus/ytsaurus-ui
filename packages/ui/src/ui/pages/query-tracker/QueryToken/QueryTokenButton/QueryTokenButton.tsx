import React, {type FC, useRef} from 'react';
import KeyIcon from '@gravity-ui/icons/svgs/key.svg';
import {Button, Icon} from '@gravity-ui/uikit';
import {QueryTokenDropdown} from './QueryTokenDropdown';
import {useToggle} from 'react-use';
import {PopupWithCloseButton} from '../../QuerySettingsButton/PopupWithCloseButton';
import {useSelector} from '../../../../store/redux-hooks';
import {selectQuerySecrets} from '../../../../store/selectors/query-tracker/query';

import i18n from './i18n';

export const QueryTokenButton: FC<{toolbar?: boolean}> = ({toolbar}) => {
    const btnRef = useRef<HTMLButtonElement>(null);
    const [open, toggleOpen] = useToggle(false);
    const haveSecrets = useSelector(selectQuerySecrets).length > 0;

    const outlinedView = haveSecrets ? 'outlined-info' : 'outlined';

    return (
        <>
            <Button
                ref={btnRef}
                view={toolbar ? 'flat' : outlinedView}
                size={toolbar ? 'm' : 'l'}
                title={i18n('title_tokens')}
                aria-label={i18n('title_tokens')}
                onClick={toggleOpen}
            >
                <Icon data={KeyIcon} size={16} />
            </Button>
            <PopupWithCloseButton anchorRef={btnRef} open={open} onClose={toggleOpen}>
                <QueryTokenDropdown />
            </PopupWithCloseButton>
        </>
    );
};
