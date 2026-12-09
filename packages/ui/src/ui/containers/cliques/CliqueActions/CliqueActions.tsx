import React from 'react';
import cn from 'bem-cn-lite';

import {Button, DropdownMenu, type DropdownMenuItem} from '@gravity-ui/uikit';

import Icon from '../../../components/Icon/Icon';

import {CliqueConfirmation} from '../CliqueConfirmation/CliqueConfirmation';

import './CliqueActions.scss';

import i18n from './i18n';

const block = cn('clique-clique-actions');

export function CliqueActions({
    alias,
    pool,
    showAllButtons,
    allButtonsClassName,
    onAction,
    onSqlClick,
    color,
}: {
    showAllButtons?: boolean;
    allButtonsClassName?: string;
    alias: string;
    pool?: string;
    onSqlClick: (alias: string) => void;
    onAction?: (action: 'remove' | 'start' | 'stop') => void;
    color?: 'secondary';
}) {
    const [visibleConfirmation, setVisibleConirmation] = React.useState<
        undefined | 'remove' | 'start' | 'stop'
    >();

    const start = {
        icon: <Icon awesome="play-circle" />,
        text: i18n('action_start'),
        action: () => {
            setVisibleConirmation('start');
        },
    };
    const stop = {
        icon: <Icon awesome="stop-circle" />,
        text: i18n('action_stop'),
        action: () => {
            setVisibleConirmation('stop');
        },
    };
    const remove = {
        icon: <Icon awesome="trash-alt" />,
        text: i18n('action_remove'),
        action: () => {
            setVisibleConirmation('remove');
        },
    };

    const menuItems: Array<Array<DropdownMenuItem>> = [[start, stop], [remove]];

    const sqlButton = (
        <Button
            view={color === 'secondary' ? 'flat-secondary' : 'flat'}
            onClick={() => onSqlClick(alias)}
        >
            <Icon awesome="sql" />
        </Button>
    );

    return (
        <React.Fragment>
            {visibleConfirmation !== undefined && (
                <CliqueConfirmation
                    alias={alias}
                    pool={pool}
                    action={visibleConfirmation}
                    onClose={() => setVisibleConirmation(undefined)}
                    onAction={onAction}
                />
            )}
            {showAllButtons ? (
                <span className={block('clique-clique-actions', allButtonsClassName)}>
                    <span className={block('item')}>{sqlButton}</span>

                    <span className={block('item')}>
                        <Button
                            title={i18n('action_start')}
                            view="outlined"
                            onClick={() => {
                                start.action();
                            }}
                        >
                            <Icon awesome="play-circle" />
                        </Button>
                    </span>

                    <span className={block('item')}>
                        <Button
                            title={i18n('action_stop')}
                            view="outlined"
                            onClick={() => {
                                stop.action();
                            }}
                        >
                            <Icon awesome="stop-circle" />
                        </Button>
                    </span>

                    <Button
                        title={i18n('action_remove')}
                        view="outlined"
                        onClick={() => {
                            remove.action();
                        }}
                    >
                        <Icon awesome="trash-alt" />
                    </Button>
                </span>
            ) : (
                <React.Fragment>
                    {sqlButton}
                    <DropdownMenu
                        renderSwitcher={(props) => (
                            <Button
                                {...props}
                                view={color === 'secondary' ? 'flat-secondary' : 'flat'}
                            >
                                <Icon awesome="ellipsis-h" />
                            </Button>
                        )}
                        items={menuItems}
                    />
                </React.Fragment>
            )}
        </React.Fragment>
    );
}
