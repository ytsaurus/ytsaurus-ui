import React from 'react';

import {type Int64} from '../../../../../../../shared/yt-types';
import {type YTError} from '../../../../../../../@types/types';
import {YTDFDialog, makeErrorFields} from '../../../../../../containers/Dialog';

import {loadPatchCancellationPreview} from '../../../../../../store/actions/flow/specs';
import {dynamicSpecEdits, dynamicSpecPath} from '../../../../../../utils/flow/dynamic-spec';
import {Yson} from '../../../../../../components/Yson/Yson';
import Loader from '../../../../../../components/Loader/Loader';

import i18n from '../../i18n';

type Props = {
    pipelinePath?: string;
    restore?: boolean;
    patch: Int64;
    version: Int64;
    onCancel: (patch: Int64, version: Int64) => Promise<void>;
    onClose: () => void;
};

export function CancelDynamicSpecPatchDialog({
    pipelinePath,
    restore,
    patch,
    version,
    onCancel,
    onClose,
}: Props) {
    const [error, setError] = React.useState<YTError>();

    const [preview, setPreview] =
        React.useState<Array<{path: string; before: unknown; after: unknown}>>();
    React.useEffect(() => {
        if (!pipelinePath) return;
        let active = true;
        loadPatchCancellationPreview(pipelinePath, patch, version)
            .then(({before, after}) => {
                if (!active) return;
                const changes = dynamicSpecEdits(before, after);
                const previous = new Map(
                    dynamicSpecEdits(after, before).map((edit) => [
                        dynamicSpecPath(edit.path),
                        edit.value,
                    ]),
                );
                setPreview(
                    changes.map(({path, value}) => ({
                        path: dynamicSpecPath(path),
                        before: previous.get(dynamicSpecPath(path)),
                        after: value,
                    })),
                );
            })
            .catch((cause) => {
                if (active) setError(cause as YTError);
            });
        return () => {
            active = false;
        };
    }, [pipelinePath, patch, version]);

    let previewContent: React.ReactNode = null;
    if (preview) {
        previewContent = preview.length ? (
            <Yson value={preview} />
        ) : (
            i18n('context_no-effective-change')
        );
    } else if (pipelinePath && !error) {
        previewContent = <Loader />;
    }

    return (
        <YTDFDialog
            visible
            size={pipelinePath ? 'm' : 's'}
            pristineSubmittable
            onClose={onClose}
            headerProps={{
                title: restore ? i18n('action_restore-patch') : i18n('title_cancel-patch'),
            }}
            footerProps={{
                textApply: restore
                    ? i18n('action_restore-patch')
                    : i18n('action_confirm-cancel-patch'),
                textCancel: restore ? undefined : i18n('action_keep-patch'),
                propsButtonApply: {
                    view: restore ? 'action' : 'outlined-danger',
                    disabled: Boolean(pipelinePath && !preview),
                },
            }}
            onAdd={async () => {
                setError(undefined);
                try {
                    await onCancel(patch, version);
                } catch (cause) {
                    setError(cause as YTError);
                    throw cause;
                }
            }}
            fields={[
                {
                    name: 'confirmation',
                    type: 'block',
                    extras: {
                        children: restore
                            ? i18n('context_restore')
                            : i18n('context_cancel-patch-confirm'),
                    },
                },
                ...(previewContent
                    ? [
                          {
                              name: 'preview',
                              type: 'block' as const,
                              extras: {children: previewContent},
                          },
                      ]
                    : []),
                ...makeErrorFields([error]),
            ]}
        />
    );
}
