import {selectCliqueFamily} from '../../../store/selectors/chyt/family';
import React from 'react';
import {YTApiId, ytApiV4Id} from '../../../rum/rum-wrap-api';
import {wrapApiPromiseByToaster} from '../../../utils/utils';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import cn from 'bem-cn-lite';

import {Button, DropdownMenu, type DropdownMenuItem} from '@gravity-ui/uikit';

import Icon from '../../../components/Icon/Icon';
import {useClusterFromLocation} from '../../../hooks/use-cluster';
import {updateQueryDraft} from '../../../store/actions/query-tracker/query';
import {QueryEngine} from '../../../../shared/constants/engines';
import UIFactory from '../../../UIFactory';

import {ChytConfirmation} from '../ChytConfirmation/ChytConfirmation';

import './ChytCliqueActions.scss';

import i18n from './i18n';

const block = cn('chyt-clique-actions');

export function useCliqueOnSqlAction(openWidget: () => void) {
    const family = useSelector(selectCliqueFamily);
    const cluster = useClusterFromLocation();
    const dispatch = useDispatch();
    const requestId = React.useRef(0);
    React.useEffect(
        () => () => {
            ++requestId.current;
        },
        [cluster, family],
    );

    return React.useCallback(
        (alias: string) => {
            if (family === 'dq') {
                const id = ++requestId.current;
                wrapApiPromiseByToaster(
                    ytApiV4Id.get<string>(YTApiId.dqQueryClusterName, {
                        path: '//sys/@cluster_name',
                    }),
                    {toasterName: 'dqQueryCluster', skipSuccessToast: true},
                )
                    .then(({value}) => {
                        if (id !== requestId.current) return;
                        dispatch(
                            updateQueryDraft({
                                engine: QueryEngine.YQL,
                                query: `PRAGMA DqEngine="force";\nPRAGMA dq.Clique=${JSON.stringify(`${value}.${alias}`)};\nSELECT 1;`,
                                settings: {cluster: value},
                            }),
                        );
                        openWidget();
                    })
                    .catch(() => undefined);
            } else if (!UIFactory.onChytAliasSqlClick) {
                setTimeout(() => {
                    dispatch(
                        updateQueryDraft({
                            engine: QueryEngine.CHYT,
                            query: `SELECT 1;`,
                            settings: {cluster, clique: alias},
                        }),
                    );
                }, 500);
                openWidget();
            } else {
                UIFactory.onChytAliasSqlClick({alias, cluster});
            }
        },
        [cluster, family, openWidget, dispatch],
    );
}

export function ChytCliqueActions({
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
                <ChytConfirmation
                    alias={alias}
                    pool={pool}
                    action={visibleConfirmation}
                    onClose={() => setVisibleConirmation(undefined)}
                    onAction={onAction}
                />
            )}
            {showAllButtons ? (
                <span className={block('chyt-clique-actions', allButtonsClassName)}>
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
