import React from 'react';
import cn from 'bem-cn-lite';
import moment from 'moment';
import {
    ArrowToggle,
    Button,
    Disclosure,
    Flex,
    Icon,
    Link,
    SegmentedRadioGroup,
    Text,
    Tooltip,
} from '@gravity-ui/uikit';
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
import {YTErrorBlock} from '../../../../../containers/Block/Block';
import {useFlowDynamicSpecBaseQuery} from '../../../../../store/api/yt/flow';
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

const DynamicSpecPatchDiff = React.lazy(
    () => import(/* webpackChunkName: "flow-dynamic-spec-patch-diff" */ './DynamicSpecPatchDiff'),
);

const block = cn('yt-flow-dynamic-spec');

function renderRevisionLink(url: string | null | undefined, maxLength?: number) {
    if (!url) {
        return null;
    }

    const label = url.split('/').pop() || url;
    return (
        <Link href={url} title={label} target="_blank" rel="noopener noreferrer">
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
    withCancelPreview: boolean;
    onCancel: (patch: Int64, version: Int64) => Promise<void>;
    onReset: (version: Int64) => Promise<void>;
};

function PatchSection({
    showLabel,
    hideLabel,
    defaultExpanded = false,
    children,
}: React.PropsWithChildren<{showLabel: string; hideLabel: string; defaultExpanded?: boolean}>) {
    return (
        <Disclosure defaultExpanded={defaultExpanded} keepMounted={false}>
            <Disclosure.Summary>
                {({expanded, onClick, id, ariaControls}) => (
                    <Button
                        id={id}
                        aria-controls={ariaControls}
                        aria-expanded={expanded}
                        onClick={onClick}
                        size="s"
                        view="outlined"
                    >
                        <Button.Icon>
                            <ArrowToggle size={12} direction={expanded ? 'top' : 'bottom'} />
                        </Button.Icon>
                        {expanded ? hideLabel : showLabel}
                    </Button>
                )}
            </Disclosure.Summary>
            <div className={block('section-content')}>{children}</div>
        </Disclosure>
    );
}

type PatchTableProps = Pick<DynamicSpecProps, 'pipelinePath' | 'settings'> & {version: string};
const PatchTableContext = React.createContext<PatchTableProps | null>(null);

function PatchDiff({
    pipelinePath,
    version,
    settings,
    patch,
}: PatchTableProps & {patch: FlowDynamicSpecPatch}) {
    const {currentData, error} = useFlowDynamicSpecBaseQuery({
        parameters: {pipeline_path: pipelinePath},
        version,
    });
    if (error) return <YTErrorBlock error={error} />;
    if (currentData && String(ypath.getValue(currentData.version)) !== version) {
        return <Text color="secondary">{i18n('context_patch-version-changed')}</Text>;
    }
    return (
        <React.Suspense fallback={<Loader />}>
            <DynamicSpecPatchDiff base={currentData?.spec} patch={patch} settings={settings} />
        </React.Suspense>
    );
}

function PatchDiffCell({
    row: {original: patch},
}: tanstack.CellContext<FlowDynamicSpecPatch, unknown>) {
    const context = React.useContext(PatchTableContext);
    if (!context) return null;
    return (
        <Flex direction="column" gap={2}>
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
            <PatchSection
                showLabel={i18n('action_show-preview')}
                hideLabel={i18n('action_hide-preview')}
                defaultExpanded
            >
                <Yson
                    className={block('preview')}
                    value={dynamicSpecPatchDiff(patch)}
                    settings={{...context.settings, format: 'json', compact: false, break: true}}
                />
            </PatchSection>
            {patch.zero_diff !== true && (
                <PatchSection
                    showLabel={i18n('action_show-diff')}
                    hideLabel={i18n('action_hide-diff')}
                >
                    <PatchDiff {...context} patch={patch} />
                </PatchSection>
            )}
        </Flex>
    );
}

export function DynamicSpec({
    data,
    view,
    onViewChange,
    loading,
    settings,
    renderEffective,
    pipelinePath,
    onUpdate,
    withCancelPreview,
    onCancel,
    onReset,
}: DynamicSpecProps) {
    const renderRowExtraTools: RenderRowExtraTools = ({path}) => {
        if (!data?.blame || path?.[0] !== 'spec') {
            return null;
        }
        const source = dynamicSpecSource(data.blame, path.slice(1));
        if (!source?.author && !source?.comment) {
            return null;
        }
        const author = source.author ? `(${source.author})` : '';
        return (
            <div
                className={block('attribution')}
                data-qa="dynamic-spec-blame"
                title={[author, source.comment].filter(Boolean).join(' ')}
            >
                <div className={block('comment')}>
                    {author}
                    {author && source.comment && ' '}
                    {source.comment && <Markdown text={source.comment} errorMode="inline" />}
                </div>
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
            header: () => i18n('field_patch'),
            cell: PatchDiffCell,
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
                const commit = renderRevisionLink(patch.commit_url, 8);
                const revision = renderRevisionLink(patch.revision_url);
                if (!commit && !revision) {
                    return '—';
                }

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
                            <PatchTableContext.Provider
                                value={{
                                    pipelinePath,
                                    settings,
                                    version: String(ypath.getValue(data.version)),
                                }}
                            >
                                <DataTableGravity
                                    table={table}
                                    className={block('patches-table')}
                                    headerCellClassName={(header) =>
                                        header.column.id === 'diff' ? block('diff-column') : ''
                                    }
                                />
                            </PatchTableContext.Provider>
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
                    pipelinePath={withCancelPreview ? pipelinePath : undefined}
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
