import React, {type FC, type MouseEvent} from 'react';
import {useSelector} from '../../../store/redux-hooks';
import {Icon} from '@gravity-ui/uikit';
import Button from '../../../components/Button/Button';
import Modal from '../../../components/Modal/Modal';
import FilePlusIcon from '@gravity-ui/icons/svgs/file-plus.svg';
import {Page} from '../../../../shared/constants/settings';
import {selectCluster} from '../../../store/selectors/global';
import i18n from './i18n';
import {useNewQueryPrompt} from './useNewQueryPrompt';

export const NewQueryPromt = (props: {
    cancel: () => void;
    confirm: () => void;
    visible: boolean;
}) => {
    return (
        <Modal
            title={i18n('title_new-query')}
            content={i18n('confirm_new-query')}
            onCancel={props.cancel}
            onConfirm={props.confirm}
            visible={props.visible}
        />
    );
};

type Props = {
    onClick: () => void;
    hideText?: boolean;
};

export const NewQueryButton: FC<Props> = ({onClick, hideText}) => {
    const cluster = useSelector(selectCluster);
    const {requestNewQuery, promptProps} = useNewQueryPrompt(onClick);

    const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
        requestNewQuery();
    };

    return (
        <React.Fragment>
            <Button
                qa="new-query-btn"
                view="outlined-action"
                size="l"
                title={i18n('title_new-query')}
                href={`/${cluster}/${Page.QUERIES}`}
                onClick={handleClick}
            >
                <Icon data={FilePlusIcon} size={16} />
                {!hideText && i18n('action_new')}
            </Button>
            <NewQueryPromt {...promptProps} />
        </React.Fragment>
    );
};
