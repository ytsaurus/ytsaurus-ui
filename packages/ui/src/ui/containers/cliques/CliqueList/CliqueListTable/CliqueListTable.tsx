import {makeCliqueUrl} from '../../../../utils/app-url/makeCliqueUrl';
import {useCliqueOnSqlAction, useCliquePageDefinition} from '../../clique-context';
import React from 'react';
import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import cn from 'bem-cn-lite';

import {type Column} from '@gravity-ui/react-data-table';

import format from '../../../../common/hammer/format';

import {DATA_TABLE_YT_SETTINGS_UNDER_TOOLBAR} from '../../../../components/DataTableYT/constants';
import {ClipboardButton, Secondary, Tooltip} from '@ytsaurus/components';
import {DataTableYT} from '../../../../components/DataTableYT';
import ColumnHeader from '../../../../components/ColumnHeader/ColumnHeader';
import Icon from '../../../../components/Icon/Icon';
import Link from '../../../../containers/Link/Link';
import {OperationId} from '../../../../components/OperationId/OperationId';
import {SubjectCard} from '../../../../components/SubjectLink/SubjectLink';
import Label from '../../../../components/Label';

import {cliqueToggleSortState} from '../../../../store/actions/cliques/list-fitlers';
import {useClusterFromLocation} from '../../../../hooks/use-cluster';
import {
    selectCliqueListTableItems,
    selectCliqueListTableSortStateByName,
    selectCliqueListVisibleColumns,
} from '../../../../store/selectors/cliques';
import {type CliqueInfo} from '../../../../store/reducers/cliques/list';

import {CLIQUE_TABLE_TITLES} from '../../helpers/clique-list-columns';
import {OperationPool} from '../../../../components/OperationPool/OperationPool';
import {useQueryWidgetSidePanel} from '../../../../pages/query-tracker/QueryWidget/side-panel';

import {CliqueState} from '../../components/CliqueState/CliqueState';

import {CliqueActions} from '../../CliqueActions/CliqueActions';
import {useChytRestartCapability} from '../../CliqueActions/use-chyt-restart-capability';
import './CliqueListTable.scss';

const block = cn('clique-page-list-table');

function useCliqueListColumns(cluster: string, onSqlClick: (alias: string) => void) {
    const {family} = useCliquePageDefinition();
    const restartCapability = useChytRestartCapability(cluster, family);
    const checkedColumns = useSelector((state) => selectCliqueListVisibleColumns(state, family));

    const columns: Array<Column<CliqueInfo>> = React.useMemo(() => {
        const columnsByName = {
            pool: {
                name: 'pool',
                header: <CliqueListHeader column="pool" />,
                render({row}) {
                    return !row.pool ? (
                        format.NO_VALUE
                    ) : (
                        <OperationPool
                            className={block('pool')}
                            cluster={cluster}
                            pool={{pool: row.pool, tree: 'physical'}}
                        />
                    );
                },
                width: 320,
            } as Column<CliqueInfo>,
            instance_count: {
                name: 'instance_count',
                header: <CliqueListHeader column="instance_count" />,
                render({row}) {
                    return (
                        <span className={block('one-row-cell')}>
                            {row.instance_count === undefined
                                ? format.NO_VALUE
                                : format.Number(row.instance_count)}
                        </span>
                    );
                },
                align: 'right',
                width: 120,
            } as Column<CliqueInfo>,
            total_cpu: {
                name: 'cores',
                header: <CliqueListHeader column="total_cpu" />,
                render({row}) {
                    return (
                        <span className={block('one-row-cell')}>
                            {row.total_cpu === undefined
                                ? format.NO_VALUE
                                : format.Number(row.total_cpu)}
                        </span>
                    );
                },
                align: 'right',
                width: 100,
            } as Column<CliqueInfo>,
            total_memory: {
                name: 'memory',
                header: <CliqueListHeader column="total_memory" />,
                render({row}) {
                    return (
                        <span className={block('one-row-cell')}>
                            {row.total_memory === undefined
                                ? format.NO_VALUE
                                : format.Bytes(row.total_memory)}
                        </span>
                    );
                },
                align: 'right',
                width: 120,
            } as Column<CliqueInfo>,
            health: {
                name: 'health',
                header: <CliqueListHeader column="health" />,
                render({row}) {
                    return (
                        <Tooltip
                            className={block('health', block('one-row-cell'))}
                            content={format.ReadableField(row.health_reason)}
                        >
                            <CliqueState state={row.health} />
                            {row.health_reason && (
                                <Secondary>
                                    &nbsp;
                                    <Icon
                                        className={block('warn-icon')}
                                        awesome={'exclamation-triangle'}
                                    />
                                </Secondary>
                            )}
                        </Tooltip>
                    );
                },
                width: 120,
            } as Column<CliqueInfo>,
            creation_time: {
                name: 'creation_time',
                header: <CliqueListHeader column="creation_time" withUndefined />,
                render({row}) {
                    return <DateTimeCell value={row.creation_time} />;
                },
                width: 120,
            } as Column<CliqueInfo>,
            speclet_modification_time: {
                name: 'speclet_modification_time',
                header: <CliqueListHeader column="speclet_modification_time" />,
                render({row}) {
                    return <DateTimeCell value={row.speclet_modification_time} />;
                },
                width: 120,
            } as Column<CliqueInfo>,
            stage: {
                name: 'stage',
                header: <CliqueListHeader column="stage" />,
                render({row}) {
                    return (
                        <span className={block('one-row-cell')}>{<Label text={row.stage} />}</span>
                    );
                },
                width: 120,
            } as Column<CliqueInfo>,
            strawberry_state_modification_time: {
                name: 'strawberry_state_modification_time',
                header: <CliqueListHeader column="strawberry_state_modification_time" />,
                render({row}) {
                    return <DateTimeCell value={row.strawberry_state_modification_time} />;
                },
                width: 120,
            } as Column<CliqueInfo>,
            yt_operation_finish_time: {
                name: 'yt_operation_finish_time',
                header: <CliqueListHeader column="yt_operation_finish_time" withUndefined />,
                render({row}) {
                    return <DateTimeCell value={row.yt_operation_finish_time} />;
                },
                width: 120,
            } as Column<CliqueInfo>,
            yt_operation_start_time: {
                name: 'yt_operation_start_time',
                header: <CliqueListHeader column="yt_operation_start_time" withUndefined />,
                render({row}) {
                    return <DateTimeCell value={row.yt_operation_start_time} />;
                },
                width: 120,
            } as Column<CliqueInfo>,
            creator: {
                name: 'creator',
                header: <CliqueListHeader column="creator" />,
                render({row}) {
                    return (
                        <div className={block('one-row-cell', block('creator'))}>
                            {!row.creator ? (
                                format.NO_VALUE
                            ) : (
                                <SubjectCard className={block('full-width')} name={row.creator} />
                            )}
                        </div>
                    );
                },
                width: 120,
            } as Column<CliqueInfo>,
            state: {
                name: 'state',
                header: <CliqueListHeader column="state" />,
                render({row}) {
                    return (
                        <span className={block('one-row-cell')}>
                            <CliqueState state={row.state} />
                        </span>
                    );
                },
                width: 120,
            } as Column<CliqueInfo>,
        };

        const res = checkedColumns.map((i) => columnsByName[i]);
        return [
            {
                name: 'alias',
                header: <CliqueListHeader column="alias" />,
                render({row}) {
                    return (
                        <div>
                            <Link
                                url={makeCliqueUrl({cluster, family, alias: row.alias})}
                                theme="primary"
                                routed
                            >
                                {row.alias}
                            </Link>
                            <ClipboardButton
                                text={row.alias}
                                view="clear"
                                visibleOnRowHover
                                inlineMargins
                            />
                            <div>
                                <OperationId
                                    id={row.yt_operation_id}
                                    cluster={cluster}
                                    color="secondary"
                                    allowCopy
                                />
                            </div>
                        </div>
                    );
                },
            } as Column<CliqueInfo>,
            ...res,
            {
                name: 'actions',
                header: '',
                render({row}) {
                    return (
                        <span className={block('one-row-cell')}>
                            <CliqueActions
                                alias={row.alias}
                                pool={row.pool}
                                state={row.state}
                                restartCapability={restartCapability}
                                onSqlClick={onSqlClick}
                                color="secondary"
                            />
                        </span>
                    );
                },
                align: 'center',
                width: 60,
            } as Column<CliqueInfo>,
        ];
    }, [cluster, family, checkedColumns, onSqlClick, restartCapability]);

    return columns;
}

function CliqueListHeader({
    column,
    withUndefined,
}: {
    column: keyof CliqueInfo;
    withUndefined?: boolean;
}) {
    const {family} = useCliquePageDefinition();
    const dispatch = useDispatch();
    const sortState = useSelector((state) => selectCliqueListTableSortStateByName(state, family));
    return (
        <ColumnHeader<typeof column>
            allowUnordered
            withUndefined={withUndefined}
            column={column}
            title={CLIQUE_TABLE_TITLES[column]}
            {...sortState[column]}
            onSort={(col, nextOrder, options) => {
                dispatch(cliqueToggleSortState(family, col, nextOrder, options));
            }}
        />
    );
}

function DateTimeCell({value}: {value?: string}) {
    if (!value) {
        return <span className={block('one-row-cell')}>{format.NO_VALUE}</span>;
    }

    const time: string = format.DateTime(value);
    const lastSpace = time.lastIndexOf(' ');
    return (
        <React.Fragment>
            <span>{time.substring(0, lastSpace)}</span>
            <div>{time.substring(lastSpace + 1)}</div>
        </React.Fragment>
    );
}

function CliqueListTable() {
    const {family} = useCliquePageDefinition();
    const items = useSelector((state) => selectCliqueListTableItems(state, family));
    const cluster = useClusterFromLocation();

    const {openWidget, widgetContent} = useQueryWidgetSidePanel();
    const onSqlClick = useCliqueOnSqlAction(openWidget);

    const columns = useCliqueListColumns(cluster, onSqlClick);

    return (
        <React.Fragment>
            <DataTableYT
                className={block()}
                settings={DATA_TABLE_YT_SETTINGS_UNDER_TOOLBAR}
                useThemeYT
                columns={columns}
                data={items}
            />
            {widgetContent}
        </React.Fragment>
    );
}

export default React.memo(CliqueListTable);
