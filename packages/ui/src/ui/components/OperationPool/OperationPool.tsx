import React from 'react';
import cn from 'bem-cn-lite';
import {Ghost} from '@gravity-ui/icons';
import {Icon as UIKitIcon} from '@gravity-ui/uikit';

import Icon from '../../components/Icon/Icon';
import Link from '../../containers/Link/Link';
import Button from '../../components/Button/Button';
import {Tooltip} from '@ytsaurus/components';

import {Page} from '../../constants/index';
import {SchedulingTab} from '../../constants/scheduling';
import ghostPlusSvg from '../../assets/img/svg/ghost-plus.svg';

import {LightWeightIcon} from './LightWeightIcon';
import i18n from './i18n';

import './OperationPool.scss';

const block = cn('operation-pool');

const renderButton = (
    onEdit?: () => void,
    {
        detachable,
        visibility,
    }: {detachable?: boolean; visibility?: OperationPoolProps['editBtnVisibility']} = {},
) => {
    return !onEdit ? null : (
        <span
            className={block('pool-edit', {
                detachable: detachable && visibility !== 'always',
                visibility,
            })}
        >
            <Button
                size="s"
                view="flat-secondary"
                onClick={onEdit}
                title={i18n('action_edit-pool')}
            >
                <Icon awesome="pencil" />
            </Button>
        </span>
    );
};

export type OperationPoolProps = {
    operationRefId?: string;
    className?: string;
    cluster: string;
    allowDetachEditBtn?: boolean;
    onEdit?: () => void;
    editBtnVisibility?: 'always' | 'by-hover';
    state?: 'completed' | 'failed' | 'aborted' | string;
    pool: {
        pool: string;
        tree: string;
        isEphemeral?: boolean;
        createEphemeralSubpools?: boolean;
        isLightweight?: boolean;
        weight?: number;
    };
    erased?: boolean;
    hideIcon?: boolean;
    hideTree?: boolean;

    routed?: boolean;

    theme?: 'primary';
};

export function OperationPool({
    operationRefId,
    className,
    cluster,
    allowDetachEditBtn,
    onEdit,
    editBtnVisibility = 'by-hover',
    pool,
    state,
    erased,
    hideIcon,
    hideTree,
    routed,
    theme,
}: OperationPoolProps) {
    const url =
        `/${cluster}/${Page.SCHEDULING}/${SchedulingTab.OVERVIEW}?pool=${pool.pool}&tree=${pool.tree}` +
        (operationRefId ? `&operation_ref=${operationRefId}` : '');

    const isCorrectState = state !== 'completed' && state !== 'failed' && state !== 'aborted';
    const title = `${pool.pool} [${pool.tree}]`;
    const {isEphemeral, createEphemeralSubpools, isLightweight} = pool;

    return (
        <li className={block(null, className)} key={pool.tree}>
            <span className="elements-ellipsis">
                <Link
                    url={url}
                    title={title}
                    theme={theme}
                    routed={routed}
                    routedPreserveLocation={routed}
                >
                    {!hideIcon && <Icon awesome="tasks" size={14} />}
                    <span className={block('pool-link', {'no-icon': hideIcon})}>{pool.pool}</span>
                </Link>

                {!hideTree && (
                    <span className={block('pool-tree')}>
                        [
                        <span
                            className={block('pool-tree-name', {
                                erased: Boolean(erased),
                            })}
                        >
                            {pool.tree}
                        </span>
                        ]
                    </span>
                )}
            </span>

            {!hideIcon && isEphemeral && (
                <Tooltip
                    className={block('pool-indicator')}
                    content={i18n('context_ephemeral-pool')}
                >
                    <UIKitIcon data={Ghost} size={14} />
                </Tooltip>
            )}
            {!hideIcon && createEphemeralSubpools && (
                <Tooltip
                    className={block('pool-indicator')}
                    content={i18n('context_allows-ephemeral-subpools')}
                >
                    <UIKitIcon data={ghostPlusSvg} size={14} />
                </Tooltip>
            )}
            {!hideIcon && isLightweight && <LightWeightIcon className={block('pool-indicator')} />}
            {isCorrectState &&
                renderButton(onEdit, {
                    detachable: allowDetachEditBtn,
                    visibility: editBtnVisibility,
                })}
        </li>
    );
}
