import React, {Component} from 'react';
import ypath from '../../../../common/thor/ypath';
import hammer from '../../../../common/hammer';
import sortBy_ from 'lodash/sortBy';
import cn from 'bem-cn-lite';

import ColumnHeader from '../../../../components/ColumnHeader/ColumnHeader';
import ClickableAttributesButton from '../../../../components/AttributesButton/ClickableAttributesButton';
import TableActions from '../../../../pages/navigation/content/Table/TableOverview/TableActions';
import TableMeta from '../../../../pages/navigation/content/Table/TableMeta/TableMeta';
import {CurrentPathActions} from '../../../../pages/navigation/components/CurrentPathActions/CurrentPathActions';
import LoadDataHandler from '../../../../containers/LoadDataHandler/LoadDataHandler';
import {ClipboardButton, Tooltip} from '@ytsaurus/components';
import ElementsTable from '../../../../components/ElementsTable/ElementsTable';
import StatusBulb from '../../../../components/StatusBulb/StatusBulb';
import Icon from '../../../../components/Icon/Icon';
import Link from '../../../../containers/Link/Link';
import {StickyContainer} from '../../../../components/StickyContainer/StickyContainer';
import {Toolbar} from '../../../../components/WithStickyToolbar/Toolbar/Toolbar';
import {Page} from '../../../../constants/index';
import {ReplicatedTableSettingsButton} from './ReplicatedTableSettings';
import {ReplicaStatusesCell} from './ReplicaStatusesCell/ReplicaStatusesCell';
import {NAVIGATION_REPLICATED_TABLE_ID} from '../../../../constants/navigation/content/replicated-table';
import {getQueueConsumerRole} from '../../../../utils/navigation/getQueueConsumerRole';
import {CypressNodeTypes} from '../../../../utils/cypress-attributes';
import {type ReplicaInfo} from '../../../../store/reducers/navigation/content/replicated-table';
import {type ReplicaStatuses} from '../../../../store/api/navigation/replica-statuses/endpoints';
import {type ColumnInfo} from '../../../../components/ElementsTable/ElementsTableHeader';
import {type ReplicatedTableConnectedProps} from './ReplicatedTable';
import i18n from './i18n';

const block = cn('navigation-replicated-table');

const tableSets = {
    default: {
        items: [
            'name',
            'cluster',
            'content_type',
            'mode',
            'error_count',
            'diagnostics',
            'replication_lag_time',
            'state',
            'actions',
        ],
    },
    'with-auto-switch': {
        items: [
            'name',
            'cluster',
            'content_type',
            'mode',
            'error_count',
            'diagnostics',
            'replication_lag_time',
            'automatic_mode_switch',
            'state',
            'actions',
        ],
    },
};

type Props = ReplicatedTableConnectedProps & {diagnostics?: ReplicaStatuses};

type ReplicaColumn = ColumnInfo & {
    allowUnordered?: boolean;
    get?: (
        replica: ReplicaInfo,
        diagnostics?: ReplicaStatuses,
    ) => string | number | boolean | number[] | null | undefined;
};

export class ReplicatedTableBase extends Component<Props> {
    static tableItems: Record<string, ReplicaColumn> = {
        name: {
            align: 'left',
            get(replica) {
                return ypath.getValue(replica, '');
            },
            get caption() {
                return i18n('field_id-path');
            },
        },
        cluster: {
            align: 'left',
            sort: true,
            allowUnordered: true,
            get(replica) {
                return ypath.getValue(replica, '/@cluster_name');
            },
            get caption() {
                return i18n('field_cluster');
            },
        },
        content_type: {
            align: 'left',
            sort: true,
            allowUnordered: true,
            get(replica) {
                return ypath.getValue(replica, '/@content_type');
            },
            get caption() {
                return i18n('field_content-type');
            },
        },
        mode: {
            align: 'left',
            sort: true,
            allowUnordered: true,
            get(replica) {
                return ypath.getValue(replica, '/@mode');
            },
            get caption() {
                return i18n('field_mode');
            },
        },
        error_count: {
            align: 'center',
            sort: true,
            allowUnordered: true,
            get(replica) {
                return ypath.getValue(replica, '/@error_count');
            },
            get caption() {
                return i18n('field_error-count');
            },
        },
        diagnostics: {
            align: 'left',
            sort: true,
            allowUnordered: true,
            get(replica, diagnostics) {
                const output = diagnostics?.[replica.$value]?.output;
                return [output?.errors.length ?? 0, output?.alerts.length ?? 0];
            },
        },
        replication_lag_time: {
            align: 'right',
            sort: true,
            allowUnordered: true,
            get(replica) {
                return ypath.getValue(replica, '/@replication_lag_time');
            },
            get caption() {
                return i18n('field_replication-lag-time');
            },
        },
        state: {
            align: 'center',
            sort: true,
            allowUnordered: true,
            get(replica) {
                return ypath.getValue(replica, '/@state');
            },
            get caption() {
                return i18n('field_state');
            },
        },
        automatic_mode_switch: {
            align: 'center',
            sort: true,
            allowUnordered: true,
            get(replica) {
                const flag = ypath.getValue(replica, '/@replicated_table_tracker_enabled');
                return flag === 'true' || flag === true;
            },
            get caption() {
                return i18n('field_replicated-table-tracker');
            },
        },
        actions: {
            align: 'center',
            caption: '',
            sort: false,
        },
    };

    static renderField(item: ReplicaInfo, columnName: string) {
        const value = ReplicatedTableBase.tableItems[columnName]?.get?.(item);

        return !value ? hammer.format.NO_VALUE : value;
    }

    static renderAsReadableField(item: ReplicaInfo, columnName: string) {
        const value = ReplicatedTableBase.tableItems[columnName]?.get?.(item);

        return hammer.format['ReadableField'](value);
    }

    static renderAsTimeDuration(item: ReplicaInfo, columnName: string) {
        const value = ReplicatedTableBase.tableItems[columnName]?.get?.(item);

        return hammer.format['TimeDuration'](Number(value));
    }

    static renderName(replica: ReplicaInfo) {
        const value = ypath.getValue(replica, '');
        const attributes = ypath.getValue(replica, '/@');
        const [path, cluster] = ypath.getValues(attributes, ['/replica_path', '/cluster_name']);
        const copy = {
            get pathTitle() {
                return i18n('action_copy-replica-path');
            },
            get idTitle() {
                return i18n('action_copy-replica-id');
            },
        };

        const replicaLink = <Link url={`/${cluster}/${Page.NAVIGATION}?path=${path}`}>{path}</Link>;

        return (
            <div>
                <span className="elements-ellipsis elements-monospace">
                    <ClipboardButton
                        text={value}
                        view="flat-secondary"
                        size="s"
                        title={copy.idTitle}
                    />
                    {value}
                </span>
                <br />
                <span className="elements-ellipsis elements-secondary-text">
                    <ClipboardButton
                        text={path}
                        view="flat-secondary"
                        size="s"
                        title={copy.pathTitle}
                    />{' '}
                    {i18n('field_path')} {replicaLink}
                </span>
            </div>
        );
    }

    static renderState(item: ReplicaInfo) {
        const state: 'enabled' | 'disabled' = ypath.getValue(item, '/@state');

        return <StatusBulb theme={state} />;
    }

    static renderAutomaticModeSwitch(
        enableTableTracker: boolean | undefined,
        item: ReplicaInfo,
        columnName: string,
    ) {
        const value = ReplicatedTableBase.tableItems[columnName]?.get?.(item);
        let theme: React.ComponentProps<typeof StatusBulb>['theme'] = 'unknown';
        if (enableTableTracker) {
            theme = value ? 'enabled' : 'disabled';
        }
        const title = value ? i18n('value_enabled') : i18n('value_disabled');
        return (
            <Tooltip
                content={enableTableTracker ? title : i18n('context_disabled-by-table-settings')}
            >
                <StatusBulb theme={theme} />
                {!enableTableTracker && (
                    <Icon
                        color="secondary"
                        awesome="question-circle"
                        className={block('info-icon')}
                    />
                )}
            </Tooltip>
        );
    }
    getSortedReplicas(): ReplicaInfo[] {
        const {replicas, sortState} = this.props;

        if (!sortState || !sortState.field) {
            return replicas;
        }
        const {field, asc} = sortState;
        if (field === 'diagnostics') {
            return hammer.utils.sort(replicas, sortState, ReplicatedTableBase.tableItems, {
                addGetParams: [this.props.diagnostics],
            });
        }
        const getValueByField =
            field === 'cluster_name' || field === 'replica_path'
                ? (replica: ReplicaInfo) => ypath.getValue(replica, `/@${field}`)
                : ReplicatedTableBase.tableItems[field]?.get;

        if (!getValueByField) {
            return replicas;
        }
        const sortedReplicas = sortBy_(replicas, (replica) => getValueByField(replica));

        return asc ? sortedReplicas : sortedReplicas.reverse();
    }

    renderNameHeader = () => {
        const {sortState} = this.props;

        const isSortedByCluster = sortState?.field === 'cluster_name';
        const isSortedByPath = sortState?.field === 'replica_path';
        const isSorted = isSortedByCluster || isSortedByPath;
        const order = sortState?.asc ? 'asc' : 'desc';

        return (
            <ColumnHeader
                column={isSortedByPath ? 'replica_path' : 'cluster_name'}
                order={isSorted ? order : undefined}
                title={i18n('field_id-path')}
                options={[
                    {
                        column: 'cluster_name',
                        title: i18n('field_replica-id'),
                        allowUnordered: true,
                    },
                    {
                        column: 'replica_path',
                        title: i18n('field_replica-path'),
                        allowUnordered: true,
                    },
                ]}
                onSort={(columnName) => {
                    this.props.toggleReplicatedTableSortOrder(columnName, true, false);
                }}
            />
        );
    };

    get tableSettings() {
        const {loading, loaded, tableMode, enable_replicated_table_tracker} = this.props;

        const role = getQueueConsumerRole(this.props.attributes);
        const items = {
            ...ReplicatedTableBase.tableItems,
            diagnostics: role
                ? {
                      ...ReplicatedTableBase.tableItems.diagnostics,
                      caption: (
                          <Tooltip content={i18n('context_queue-consumer-health')}>
                              <span>
                                  {i18n(
                                      role === 'queue'
                                          ? 'field_queue-health'
                                          : 'field_consumer-health',
                                  )}
                              </span>
                          </Tooltip>
                      ),
                  }
                : undefined,
            name: {
                ...ReplicatedTableBase.tableItems.name,
                renderHeader: this.renderNameHeader,
            },
        };
        return {
            css: block(),
            theme: 'light',
            size: 's',
            striped: false,
            itemHeight: 65,
            isLoading: loading && !loaded,
            tableId: NAVIGATION_REPLICATED_TABLE_ID,
            getEffectiveSortState: () => this.props.sortState || null,
            columns: {
                items,
                sets: tableSets,
                mode: tableMode,
            },
            templates: {
                name: ReplicatedTableBase.renderName,
                cluster: ReplicatedTableBase.renderField,
                content_type: ReplicatedTableBase.renderField,
                mode: ReplicatedTableBase.renderField,
                diagnostics: (replica: ReplicaInfo) => (
                    <ReplicaStatusesCell result={this.props.diagnostics?.[replica.$value]} />
                ),
                error_count: ReplicatedTableBase.renderAsReadableField,
                state: ReplicatedTableBase.renderState,
                automatic_mode_switch: ReplicatedTableBase.renderAutomaticModeSwitch.bind(
                    null,
                    enable_replicated_table_tracker,
                ),
                replication_lag_time: ReplicatedTableBase.renderAsTimeDuration,
                actions: this.renderActions,
            },
            computeKey(item: ReplicaInfo) {
                return item.$value;
            },
            onSort: (columnName: string) => {
                const column = ReplicatedTableBase.tableItems[columnName];

                this.props.toggleReplicatedTableSortOrder(
                    columnName,
                    column?.allowUnordered,
                    column?.sortWithUndefined,
                );
            },
        };
    }

    renderActions = (replica: ReplicaInfo) => {
        const {attributes, performReplicaAction} = this.props;
        const replicaValue = ypath.getValue(replica, '');
        const replicaAttributes: Record<string, unknown> = ypath.getValue(replica, '/@');

        const isAsync = replicaAttributes.mode === 'async';
        const atomicity = attributes?.atomicity;
        const replicaData = {
            caption: replicaValue,
            attributes:
                isAsync && atomicity ? {...replicaAttributes, atomicity} : replicaAttributes,
        };

        const onApply: React.ComponentProps<typeof ReplicatedTableSettingsButton>['onApply'] = (
            modeState,
        ) => {
            return performReplicaAction({...modeState, replica});
        };

        const replicatedTableTracker = ypath.getValue(
            replica,
            '/@replicated_table_tracker_enabled',
        );

        return (
            <span>
                <ClickableAttributesButton
                    title={replicaData.caption}
                    attributes={replicaData.attributes}
                    withTooltip
                />
                <ReplicatedTableSettingsButton
                    replica_cluster={ypath.getValue(replica, '/@cluster_name')}
                    replica_path={ypath.getValue(replica, '/@replica_path')}
                    state={ypath.getValue(replica, '/@state')}
                    mode={ypath.getValue(replica, '/@mode')}
                    auto_replica_tracker={
                        replicatedTableTracker === 'true' || replicatedTableTracker === true
                            ? 'enabled'
                            : 'disabled'
                    }
                    onApply={onApply}
                />
            </span>
        );
    };

    updateEnableReplicatedTableTracker = (value?: boolean) => {
        const {updateEnableReplicatedTableTracker, path, type} = this.props;
        return updateEnableReplicatedTableTracker({path, value, type});
    };

    override render() {
        const {type} = this.props;
        const hasActions = type !== CypressNodeTypes.CHAOS_REPLICATED_TABLE;

        return (
            <LoadDataHandler {...this.props}>
                <div className={block()}>
                    <TableMeta
                        onEditEnableReplicatedTableTracker={this.updateEnableReplicatedTableTracker}
                    />

                    <StickyContainer>
                        {({stickyTopClassName}) => (
                            <React.Fragment>
                                {hasActions && (
                                    <Toolbar
                                        className={stickyTopClassName}
                                        itemsToWrap={[
                                            {node: <TableActions block={block} />},
                                            {node: <CurrentPathActions />},
                                        ]}
                                    />
                                )}
                                <ElementsTable
                                    {...this.tableSettings}
                                    items={this.getSortedReplicas()}
                                />
                            </React.Fragment>
                        )}
                    </StickyContainer>
                </div>
            </LoadDataHandler>
        );
    }
}
