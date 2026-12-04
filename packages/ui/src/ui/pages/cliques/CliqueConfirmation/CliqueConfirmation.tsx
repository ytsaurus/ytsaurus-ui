import React from 'react';
import {selectCliqueFamily} from '../../../store/selectors/cliques/family';
import {useClusterFromLocation} from '../../../hooks/use-cluster';
import cn from 'bem-cn-lite';

import {Text} from '@gravity-ui/uikit';

import format from '../../../common/hammer/format';

import {YTDFDialog, makeErrorFields} from '../../../containers/Dialog';
import {Bold} from '@ytsaurus/components';
import {type YTError} from '../../../types';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import {cliqueListAction} from '../../../store/actions/cliques/list';

import './CliqueConfirmation.scss';

import i18n from './i18n';

const block = cn('clique-confirmation');

export type CliqueConfirmationProps = {
    action: 'remove' | 'start' | 'stop';
    alias: string;
    pool?: string;
    onClose: () => void;
    onAction?: (action: CliqueConfirmationProps['action']) => void;
};

export function CliqueConfirmation({
    action,
    alias,
    pool,
    onClose,
    onAction,
}: CliqueConfirmationProps) {
    const onConfirm = () => {
        if (action) {
            onAction?.(action);
        }
    };
    switch (action) {
        case 'stop':
        case 'remove':
            return <CliqueSimpleConfirmation {...{alias, action, onClose, onConfirm}} />;
        case 'start':
            return <CliqueStartConfirmation {...{alias, onClose, onConfirm, pool}} />;
        default:
            return null;
    }
}

type ConfirmationProps = {
    alias: string;
    pool?: string;
    onClose: () => void;
    onConfirm: () => void;
};

function CliqueSimpleConfirmation({
    alias,
    action,
    onClose,
    onConfirm,
}: ConfirmationProps & {action: 'remove' | 'stop'}) {
    const dispatch = useDispatch();
    const family = useSelector(selectCliqueFamily);
    const mounted = React.useRef(true);
    React.useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    const cluster = useClusterFromLocation();

    const [error, setError] = React.useState<YTError | undefined>();

    return (
        <YTDFDialog
            visible
            size="s"
            pristineSubmittable
            headerProps={{
                title: (
                    <>
                        {i18n(`title_${action}`)} {alias}
                    </>
                ),
            }}
            footerProps={{
                textApply: i18n(`action_${action}`),
            }}
            onAdd={() => {
                return dispatch(cliqueListAction(cluster, 'stop', {alias}, {family}))
                    .then(() => {
                        if (action === 'remove') {
                            return dispatch(cliqueListAction(cluster, 'remove', {alias}, {family}));
                        } else {
                            return null;
                        }
                    })
                    .then(() => {
                        if (mounted.current) {
                            onConfirm();
                            setError(undefined);
                        }
                    })
                    .catch((cause: any) => {
                        if (mounted.current) {
                            setError(cause);
                        }
                        throw cause;
                    });
            }}
            fields={[
                {
                    type: 'block',
                    name: 'text',
                    extras: {
                        children: <>{i18n('confirm_clique', {action, alias})}</>,
                    },
                },
                ...makeErrorFields([error]),
            ]}
            onClose={onClose}
        />
    );
}

type StartFormValues = {
    pool: string;
    untracked: boolean;
};

function CliqueStartConfirmation({
    alias,
    onClose,
    pool,
    onConfirm,
}: Omit<ConfirmationProps, 'action'>) {
    const dispatch = useDispatch();
    const family = useSelector(selectCliqueFamily);
    const mounted = React.useRef(true);
    React.useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    const cluster = useClusterFromLocation();
    const [error, setError] = React.useState();

    return (
        <YTDFDialog<StartFormValues>
            visible
            size="s"
            className={block('start')}
            headerProps={{
                title: (
                    <>
                        {i18n('title_start')} <Bold>{alias}</Bold>
                    </>
                ),
            }}
            footerProps={{
                textApply: i18n('action_start'),
            }}
            onClose={onClose}
            initialValues={{pool}}
            onAdd={(form) => {
                const {untracked} = form.getState().values;
                return dispatch(cliqueListAction(cluster, 'start', {alias, untracked}, {family}))
                    .then(() => {
                        if (mounted.current) {
                            onConfirm();
                            setError(undefined);
                        }
                    })
                    .catch((cause: any) => {
                        if (mounted.current) {
                            setError(cause);
                        }
                        throw cause;
                    });
            }}
            isApplyDisabled={(state) => {
                const {pool: selectedPool, untracked} = state.values;

                return Boolean(!selectedPool && !untracked);
            }}
            fields={[
                {
                    type: 'plain',
                    name: 'pool',
                    caption: i18n('field_pool'),
                    extras: {
                        placeholder: format.NO_VALUE,
                    },
                },
                {
                    type: 'tumbler',
                    name: 'untracked',
                    tooltip: i18n('context_untracked'),
                    caption: i18n('field_untracked'),
                },
                {
                    type: 'block',
                    name: 'untrackedNotice',
                    visibilityCondition: {
                        when: 'untracked',
                        isActive: (v) => v,
                    },
                    extras: {
                        children: (
                            <Text color="warning" variant="body-2">
                                {i18n('alert_untracked-discouraged')}
                            </Text>
                        ),
                    },
                },
                ...makeErrorFields([error]),
            ]}
        />
    );
}
