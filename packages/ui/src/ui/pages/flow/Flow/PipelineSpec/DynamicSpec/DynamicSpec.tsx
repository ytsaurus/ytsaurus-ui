import React from 'react';
import cn from 'bem-cn-lite';
import moment from 'moment';
import {Button, Flex, Icon, Link, SegmentedRadioGroup, Text, Tooltip} from '@gravity-ui/uikit';
import {type RenderRowExtraTools} from '@gravity-ui/react-unipika';
import {YTText} from '@ytsaurus/components';

import PencilIcon from '@gravity-ui/icons/svgs/pencil.svg';
import TrashBinIcon from '@gravity-ui/icons/svgs/trash-bin.svg';
import TriangleExclamationFillIcon from '@gravity-ui/icons/svgs/triangle-exclamation-fill.svg';

import {type FlowDynamicSpecPatch, type Int64} from '../../../../../../shared/yt-types';
import ypath from '../../../../../common/thor/ypath';
import {
    DataTableGravity,
    type tanstack,
    useTable,
} from '../../../../../components/DataTableGravity';
import {Markdown} from '../../../../../components/Markdown/Markdown';
import {Yson} from '../../../../../components/Yson/Yson';
import {YsonWithScroll} from '../../../../../components/Yson/YsonWithScroll';
import Loader from '../../../../../components/Loader/Loader';
import {
    type FlowDynamicSpecView,
    type FlowSpecState,
} from '../../../../../store/reducers/flow/specs';
import {type UnipikaSettings} from '../../../../../components/Yson/StructuredYson/StructuredYsonTypes';
import {
    type DynamicSpecEdit,
    dynamicSpecPatchDiff,
    dynamicSpecSource,
} from '../../../../../utils/flow/dynamic-spec';
import {EditDynamicSpecPatchDialog} from './EditDynamicSpecPatchDialog/EditDynamicSpecPatchDialog';
import {CancelDynamicSpecPatchDialog} from './CancelDynamicSpecPatchDialog/CancelDynamicSpecPatchDialog';
import {ResetDynamicSpecPatchesDialog} from './ResetDynamicSpecPatchesDialog/ResetDynamicSpecPatchesDialog';

import i18n from '../i18n';

import './DynamicSpec.scss';

const block = cn('yt-flow-dynamic-spec');

function renderBuildLink(url: string | null | undefined, maxLength?: number) {
    if (!url) return null;

    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        return null;
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;

    const label = parsed.pathname.split('/').pop() || parsed.hostname;
    return (
        <Link href={parsed.href} title={label} target="_blank" rel="noopener noreferrer">
            {label.slice(0, maxLength)}
        </Link>
    );
}

export type DynamicSpecProps = {
    data: FlowSpecState['data'];
    view: FlowDynamicSpecView;
    onViewChange: (view: FlowDynamicSpecView) => void;
    loading: boolean;
    settings: UnipikaSettings;
    renderEffective: (renderRowExtraTools?: RenderRowExtraTools) => React.ReactNode;
    pipelinePath: string;
    onUpdate: (
        patch: Int64,
        changes: Array<DynamicSpecEdit> | undefined,
        comment: string,
        version: Int64,
    ) => Promise<void>;
    onCancel: (patch: Int64, version: Int64) => Promise<void>;
    onReset: (version: Int64) => Promise<void>;
};

export function DynamicSpec({
    data,
    view,
    onViewChange,
    loading,
    settings,
    renderEffective,
    pipelinePath,
    onUpdate,
    onCancel,
    onReset,
}: DynamicSpecProps) {
    const renderRowExtraTools: RenderRowExtraTools = ({path}) => {
        if (!data?.blame || path?.[0] !== 'spec') return null;
        const source = dynamicSpecSource(data.blame, path.slice(1));
        if (!source) return null;
        const patchId = String(ypath.getValue(source.patch_id));
        const commit = renderBuildLink(source.commit_url, 8);
        const revision = renderBuildLink(source.revision_url);
        return (
            <div
                className={block('attribution')}
                data-qa="dynamic-spec-blame"
                title={[
                    source.author && `${i18n('field_author')}: ${source.author}`,
                    commit && `${i18n('field_commit')}: ${source.commit_url}`,
                    revision && `${i18n('field_revision')}: ${source.revision_url}`,
                    source.comment,
                    source.timestamp,
                    `${i18n('field_patch-id')}: ${patchId}`,
                ]
                    .filter(Boolean)
                    .join('\n')}
            >
                {source.author && (
                    <div>
                        {i18n('field_author')}: {source.author}
                    </div>
                )}
                {commit && (
                    <div>
                        {i18n('field_commit')}: {commit}
                    </div>
                )}
                {revision && (
                    <div>
                        {i18n('field_revision')}: {revision}
                    </div>
                )}
                {source.comment && (
                    <div className={block('comment')}>
                        <Markdown text={source.comment} errorMode="inline" />
                    </div>
                )}
                <time dateTime={source.timestamp}>
                    {moment(source.timestamp).local().format('YYYY-MM-DD HH:mm:ss')}
                </time>
                <span>
                    {i18n('field_patch-id')}: {patchId}
                </span>
            </div>
        );
    };
    const [edit, setEdit] = React.useState<{patch: FlowDynamicSpecPatch; version: Int64}>();
    const [cancelConfirmation, setCancelConfirmation] = React.useState<{
        patch: Int64;
        version: Int64;
    }>();
    const [resetConfirmation, setResetConfirmation] = React.useState<Int64>();
    const columns: Array<tanstack.ColumnDef<FlowDynamicSpecPatch>> = [
        {
            id: 'patch-id',
            header: () => i18n('field_patch-id'),
            size: 190,
            cell: ({row: {original: patch}}) => <Yson value={patch.patch_id} inline />,
        },
        {
            id: 'diff',
            header: () => i18n('field_diff'),
            size: 420,
            cell: ({row: {original: patch}}) => (
                <div className={block('diff')}>
                    {patch.zero_diff === true && (
                        <YTText as="div" className={block('zero-diff-warning')} color="warning">
                            <Icon
                                className={block('zero-diff-icon')}
                                data={TriangleExclamationFillIcon}
                                size={16}
                            />
                            <span>
                                <b>{i18n('title_zero-diff')}</b>. {i18n('alert_zero-diff')}
                            </span>
                        </YTText>
                    )}
                    <Yson
                        value={dynamicSpecPatchDiff(patch)}
                        settings={{...settings, format: 'json', compact: false, break: true}}
                    />
                </div>
            ),
        },
        {
            id: 'comment',
            header: () => i18n('field_comment'),
            size: 200,
            cell: ({row: {original: patch}}) =>
                patch.comment ? <Markdown text={patch.comment} /> : '—',
        },
        {
            id: 'author',
            header: () => i18n('field_author'),
            size: 140,
            cell: ({row: {original: patch}}) => patch.author || '—',
        },
        {
            id: 'revision',
            header: () => i18n('field_revision'),
            size: 140,
            cell: ({row: {original: patch}}) => {
                const commit = renderBuildLink(patch.commit_url, 8);
                const revision = renderBuildLink(patch.revision_url);
                if (!commit && !revision) return '—';

                return (
                    <Flex direction="column" alignItems="flex-start">
                        {commit}
                        {revision}
                    </Flex>
                );
            },
        },
        {
            id: 'time',
            header: () => i18n('field_time'),
            size: 180,
            cell: ({row: {original: patch}}) => (
                <time dateTime={patch.timestamp} title={patch.timestamp}>
                    {moment(patch.timestamp).local().format('YYYY-MM-DD HH:mm:ss')}
                </time>
            ),
        },
        {
            id: 'actions',
            header: '',
            size: 84,
            cell: ({row: {original: patch}}) => (
                <div className={block('actions')}>
                    <Tooltip content={i18n('context_update-patch')}>
                        <Button
                            size="s"
                            view="flat"
                            aria-label={`${i18n('action_update-patch')} ${ypath.getValue(patch.patch_id)}`}
                            onClick={() => data && setEdit({patch, version: data.version})}
                        >
                            <Icon data={PencilIcon} size={16} />
                        </Button>
                    </Tooltip>
                    <Tooltip content={i18n('context_cancel-patch')}>
                        <Button
                            size="s"
                            view="flat"
                            aria-label={`${i18n('action_cancel-patch')} ${ypath.getValue(patch.patch_id)}`}
                            onClick={() =>
                                data &&
                                setCancelConfirmation({
                                    patch: patch.patch_id,
                                    version: data.version,
                                })
                            }
                        >
                            <Icon data={TrashBinIcon} size={16} />
                        </Button>
                    </Tooltip>
                </div>
            ),
        },
    ];
    const table = useTable({
        enableSorting: false,
        columns,
        data: data?.patches ?? [],
        getRowId: (patch) => String(ypath.getValue(patch.patch_id)),
    });

    return (
        <div className={block()}>
            <div className={block('toolbar', {view})}>
                <SegmentedRadioGroup<FlowDynamicSpecView>
                    value={view}
                    onUpdate={onViewChange}
                    options={[
                        {value: 'effective', content: i18n('value_effective')},
                        {value: 'base', content: i18n('value_base')},
                        {value: 'patches', content: i18n('value_patches')},
                    ]}
                />
                {data && (
                    <Text as="div" color="secondary">
                        <Flex alignItems="baseline" gap={1}>
                            {i18n('field_version')}: <Yson value={data.version} inline />
                        </Flex>
                    </Text>
                )}
            </div>
            {loading && !data && <Loader />}
            {data &&
                view === 'effective' &&
                renderEffective(data.blame ? renderRowExtraTools : undefined)}
            {data && view === 'base' && (
                <YsonWithScroll
                    value={{version: data.version, spec: data.spec}}
                    settings={settings}
                />
            )}
            {data?.patches && view === 'patches' && (
                <>
                    <Text as="p" color="secondary">
                        {i18n('context_patch-order')}
                    </Text>
                    {data.patches.length ? (
                        <>
                            <Button
                                className={block('reset')}
                                view="outlined-danger"
                                onClick={() => setResetConfirmation(data.version)}
                            >
                                {i18n('action_reset-patches')}
                            </Button>
                            <DataTableGravity
                                table={table}
                                className={block('patches-table')}
                                headerCellClassName={(header) =>
                                    header.column.id === 'diff' ? block('diff-column') : ''
                                }
                            />
                        </>
                    ) : (
                        <Text as="p">{i18n('context_no-patches')}</Text>
                    )}
                </>
            )}
            {edit && (
                <EditDynamicSpecPatchDialog
                    patch={edit.patch}
                    version={edit.version}
                    pipelinePath={pipelinePath}
                    settings={settings}
                    onUpdate={onUpdate}
                    onClose={() => setEdit(undefined)}
                />
            )}
            {cancelConfirmation && (
                <CancelDynamicSpecPatchDialog
                    patch={cancelConfirmation.patch}
                    version={cancelConfirmation.version}
                    onCancel={onCancel}
                    onClose={() => setCancelConfirmation(undefined)}
                />
            )}
            {resetConfirmation !== undefined && (
                <ResetDynamicSpecPatchesDialog
                    version={resetConfirmation}
                    onReset={onReset}
                    onClose={() => setResetConfirmation(undefined)}
                />
            )}
        </div>
    );
}
