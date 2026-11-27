import {useCliqueOnSqlAction, useCliquePageDefinition} from '../clique-context';
import {makeCliqueUrl} from '../../../utils/app-url/makeCliqueUrl';
import React from 'react';
import {useDispatch, useSelector} from '../../../store/redux-hooks';
import {type RouteComponentProps, matchPath, useHistory} from 'react-router';
import moment from 'moment';
import cn from 'bem-cn-lite';

import {Loader, Text} from '@gravity-ui/uikit';

import format from '../../../common/hammer/format';

import {useUpdater} from '../../../hooks/use-updater';
import {YTErrorBlock} from '../../../containers/Block/Block';
import Label from '../../../components/Label';
import {OperationPool} from '../../../components/OperationPool/OperationPool';
import {MetaTable, type MetaTableItem} from '@ytsaurus/components';
import {OperationId} from '../../../components/OperationId/OperationId';
import {SubjectCard} from '../../../components/SubjectLink/SubjectLink';

import {useQueryWidgetSidePanel} from '../../../pages/query-tracker/QueryWidget/side-panel';

import {cliqueLoad, cliqueResetCurrentClique} from '../../../store/actions/cliques/clique';
import i18n from './i18n';
import {
    selectCliqueData,
    selectCliqueError,
    selectCliqueInitialLoading,
    selectCliqueStartError,
} from '../../../store/selectors/cliques/clique';
import {useClusterFromLocation} from '../../../hooks/use-cluster';

import {CLIQUE_TABLE_TITLES} from '../helpers/clique-list-columns';
import {CliqueState} from '../components/CliqueState/CliqueState';
import {CliqueActions} from '../CliqueActions/CliqueActions';
import {useChytRestartCapability} from '../CliqueActions/use-chyt-restart-capability';
import {CliqueTabs} from './CliqueTabs/CliqueTabs';
import {CliqueSpecletEditButton} from './CliqueSpeclet/CliqueSpeclet';

import './CliqueDetails.scss';

const block = cn('clique-page-clique');

export function CliqueDetails(props: RouteComponentProps<{alias: string}>) {
    const {cliqueTitle} = useCliquePageDefinition();
    const {family} = useCliquePageDefinition();
    const dispatch = useDispatch();
    const history = useHistory();
    const cluster = useClusterFromLocation();

    const {alias} = props.match.params;
    const update = React.useCallback(() => {
        dispatch(cliqueLoad(family, alias, cluster));
    }, [alias, cluster, dispatch, family]);

    React.useEffect(() => {
        return () => {
            dispatch(cliqueResetCurrentClique(family));
        };
    }, [alias, family, dispatch]);

    const {pool, state: cliqueState} =
        useSelector((state) => selectCliqueData(state, family)) ?? {};
    const restartCapability = useChytRestartCapability(cluster, family);
    const initialLoading = useSelector((state) => selectCliqueInitialLoading(state, family));

    useUpdater(update);

    const {openWidget, widgetContent} = useQueryWidgetSidePanel();
    const onSqlClick = useCliqueOnSqlAction(openWidget);

    return (
        <div className={block()}>
            <div className={block('header')}>
                <Text variant="header-1">
                    {cliqueTitle}{' '}
                    <Text variant="header-1" color="secondary">
                        {alias}
                    </Text>
                </Text>
                {initialLoading && <Loader className={block('loader')} size="s" />}
                <span className={block('spacer')} />

                <CliqueActions
                    key={JSON.stringify([cluster, family, alias])}
                    alias={alias}
                    pool={pool}
                    state={cliqueState}
                    restartCapability={restartCapability}
                    showAllButtons
                    onAction={(action) => {
                        if (action === 'remove') {
                            history.push(makeCliqueUrl({cluster, family}));
                        } else if (
                            action !== 'restart' ||
                            matchPath(history.location.pathname, props.match.path)?.url ===
                                props.match.url
                        ) {
                            update();
                        }
                    }}
                    onSqlClick={onSqlClick}
                />
                <span className={block('edit')}>
                    <CliqueSpecletEditButton compact />
                </span>
            </div>
            <CliqueErrors />
            <CliqueMetaTable />
            <CliqueTabs className={block('tabs')} />
            {widgetContent}
        </div>
    );
}

function CliqueErrors() {
    const {family} = useCliquePageDefinition();
    const error = useSelector((state) => selectCliqueError(state, family));
    const startError = useSelector((state) => selectCliqueStartError(state, family));
    const {health_reason} = useSelector((state) => selectCliqueData(state, family)) ?? {};

    return (
        <React.Fragment>
            {error ? <YTErrorBlock className={block('error')} error={error} bottomMargin /> : null}
            {startError ? (
                <YTErrorBlock
                    header={i18n('alert_failed-to-start')}
                    className={block('error')}
                    error={{message: startError}}
                    bottomMargin
                />
            ) : null}
            {health_reason ? (
                <YTErrorBlock
                    header={i18n('alert_health-reason')}
                    type="alert"
                    message={health_reason}
                    bottomMargin
                />
            ) : null}
        </React.Fragment>
    );
}

function CliqueMetaTable() {
    const {family} = useCliquePageDefinition();
    const cluster = useClusterFromLocation();
    const data = useSelector((state) => selectCliqueData(state, family));

    const items: Array<Array<MetaTableItem>> = React.useMemo(() => {
        const {
            pool,
            state,
            stage,
            ctl_attributes,
            yt_operation,
            health,
            incarnation_index,
            creator,
            speclet_modification_time,
            strawberry_state_modification_time,
        } = data ?? {};

        const {start_time, finish_time, id} = yt_operation ?? {};

        const start_time_number = start_time ? moment(start_time).valueOf() : undefined;
        let finish_time_number: number | undefined;
        if (finish_time) {
            finish_time_number = moment(finish_time).valueOf();
        } else if (start_time_number) {
            finish_time_number = Date.now();
        }

        const duration =
            !start_time_number || !finish_time_number
                ? undefined
                : finish_time_number - start_time_number;

        return [
            [
                {
                    key: 'health',
                    label: CLIQUE_TABLE_TITLES.health,
                    value: <CliqueState state={health} />,
                },
                {
                    key: 'state',
                    label: CLIQUE_TABLE_TITLES.state,
                    value: <CliqueState state={state} />,
                },
                {
                    key: 'pool',
                    label: CLIQUE_TABLE_TITLES.pool,
                    value: pool ? (
                        <OperationPool cluster={cluster} pool={{pool, tree: 'physical'}} />
                    ) : (
                        format.NO_VALUE
                    ),
                },
                {
                    key: 'instance_count',
                    label: CLIQUE_TABLE_TITLES.instance_count,
                    value: format.Number(ctl_attributes?.instance_count),
                },
                {
                    key: 'total_cpu',
                    label: CLIQUE_TABLE_TITLES.total_cpu,
                    value: format.Number(ctl_attributes?.total_cpu),
                },
                {
                    key: 'total_memory',
                    label: CLIQUE_TABLE_TITLES.total_memory,
                    value: format.Bytes(ctl_attributes?.total_memory),
                },
            ],
            [
                {
                    key: 'stage',
                    label: CLIQUE_TABLE_TITLES.stage,
                    value: stage ? <Label capitalize text={stage} /> : format.NO_VALUE,
                },
                {
                    key: 'incarnation-index',
                    label: i18n('field_incarnation-index'),
                    value: format.Number(incarnation_index),
                },
                {
                    key: 'creator',
                    label: CLIQUE_TABLE_TITLES.creator,
                    value: creator ? <SubjectCard name={creator} /> : format.NO_VALUE,
                },
                {
                    key: 'spectlet_modification_time',
                    label: CLIQUE_TABLE_TITLES.speclet_modification_time,
                    value: format.DateTime(speclet_modification_time),
                },
                {
                    key: 'strawberry_state_modification_time',
                    label: CLIQUE_TABLE_TITLES.strawberry_state_modification_time,
                    value: format.DateTime(strawberry_state_modification_time),
                },
            ],
            [
                {
                    key: 'yt_operation_id',
                    label: CLIQUE_TABLE_TITLES.yt_operation_id,
                    value: (
                        <div className={block('operation-id')}>
                            <OperationId id={id} cluster={cluster} />
                        </div>
                    ),
                },
                {
                    key: 'yt_operation_state',
                    label: i18n('field_yt-operation-state'),
                    value: yt_operation?.state
                        ? format.ReadableField(yt_operation?.state)
                        : format.NO_VALUE,
                },
                {
                    key: 'yt_operation_start_time',
                    label: CLIQUE_TABLE_TITLES.yt_operation_start_time,
                    value: format.DateTime(start_time),
                },
                {
                    key: 'yt_operation_finish_time',
                    label: CLIQUE_TABLE_TITLES.yt_operation_finish_time,
                    value: format.DateTime(finish_time),
                },
                {
                    key: 'duration',
                    label: i18n('field_duration'),
                    value: duration ? format.TimeDuration(duration) : format.NO_VALUE,
                },
            ],
        ];
    }, [data, cluster]);

    return <MetaTable legacyGroupSpacing items={items} />;
}
