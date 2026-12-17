import React, {type FC, useCallback, useState} from 'react';
import {Button, DropdownMenu, Icon} from '@gravity-ui/uikit';
import ArrowShapeTurnUpRightIcon from '@gravity-ui/icons/svgs/arrow-shape-turn-up-right.svg';
import ChevronUpIcon from '@gravity-ui/icons/svgs/chevron-up.svg';
import ChevronDownIcon from '@gravity-ui/icons/svgs/chevron-down.svg';
import {
    SHARED_QUERY_ACO,
    selectCurrentQueryACO,
    selectQueryId,
} from '../../../../store/selectors/query-tracker/query';
import {toggleShareQuery} from '../../../../store/actions/query-tracker/query';
import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {selectIsSupportedShareQuery} from '../../../../store/selectors/query-tracker/queryAco';
import {useToggle} from 'react-use';
import {toaster} from '../../../../utils/toaster';
import './index.scss';
import cn from 'bem-cn-lite';
import i18n from './i18n';
import {selectCluster} from '../../../../store/selectors/global/cluster';

const b = cn('query-share-button');

export function useQueryShare() {
    const dispatch = useDispatch();
    const [sending, setSending] = useState(false);
    const showShareButton = useSelector(selectIsSupportedShareQuery);
    const cluster = useSelector(selectCluster);
    const queryId = useSelector(selectQueryId);
    const queryAco = useSelector(selectCurrentQueryACO);
    const isShared = queryAco.includes(SHARED_QUERY_ACO);

    const handleToggleQuery = useCallback(async () => {
        try {
            setSending(true);
            await dispatch(toggleShareQuery());
        } finally {
            setSending(false);
        }
    }, [dispatch]);

    const handleToggleShareQuery = useCallback(async () => {
        if (queryId) {
            const queryUrl = `${window.location.origin}/${cluster}/queries/${queryId}`;
            navigator.clipboard.writeText(queryUrl);
        }
        if (!isShared) {
            await handleToggleQuery();
        }

        toaster.add({
            name: '',
            autoHiding: 5000,
            theme: 'success',
            title: i18n('alert_query-shared'),
            content: i18n('alert_query-shared-content'),
            actions: [
                {
                    label: i18n('action_unpublish'),
                    onClick: handleToggleQuery,
                },
            ],
        });
    }, [cluster, handleToggleQuery, isShared, queryId]);

    return {
        label: isShared ? i18n('value_shared') : i18n('action_share'),
        showShareButton,
        queryId,
        isShared,
        sending,
        handleToggleQuery,
        handleToggleShareQuery,
    };
}

type ShareButtonControlProps = {
    share: ReturnType<typeof useQueryShare>;
    toolbar?: boolean;
};

export const ShareButtonControl: FC<ShareButtonControlProps> = ({share, toolbar}) => {
    const [open, toggleDropdown] = useToggle(false);
    const {
        label,
        showShareButton,
        queryId,
        isShared,
        sending,
        handleToggleQuery,
        handleToggleShareQuery,
    } = share;

    if (!showShareButton) return null;

    return (
        <div className={b()}>
            <Button
                aria-label={label}
                title={label}
                disabled={toolbar && !queryId}
                onClick={handleToggleShareQuery}
                view={isShared && !toolbar ? 'flat-info' : 'flat'}
                pin={isShared ? 'round-brick' : undefined}
                selected={isShared}
                loading={sending}
            >
                <Icon data={ArrowShapeTurnUpRightIcon} width={16} />
                {toolbar ? <span className={b('label')}>{` ${label}`}</span> : ` ${label}`}
            </Button>
            {isShared && (
                <DropdownMenu
                    renderSwitcher={(props) => (
                        <Button {...props} view="flat" selected pin="brick-round">
                            <Icon size={16} data={open ? ChevronUpIcon : ChevronDownIcon} />
                        </Button>
                    )}
                    onSwitcherClick={toggleDropdown}
                    items={[
                        {
                            action: handleToggleQuery,
                            text: i18n('action_unpublish-query'),
                        },
                    ]}
                />
            )}
        </div>
    );
};

export function ShareButton() {
    const share = useQueryShare();
    return <ShareButtonControl share={share} />;
}
