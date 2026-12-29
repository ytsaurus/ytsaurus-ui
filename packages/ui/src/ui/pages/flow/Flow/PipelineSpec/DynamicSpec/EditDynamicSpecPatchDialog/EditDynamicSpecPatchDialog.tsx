import React from 'react';
import isEqual_ from 'lodash/isEqual';

import {
    type FlowDynamicSpecPatch,
    type FlowDynamicSpecSchema,
    type Int64,
} from '../../../../../../../shared/yt-types';
import {type UnipikaSettings} from '../../../../../../components/Yson/StructuredYson/StructuredYsonTypes';
import {
    decodeDynamicSpecValue,
    dynamicSpecPatchChangesFromDiff,
    dynamicSpecPatchDiff,
    encodeDynamicSpecValue,
} from '../../../../../../utils/flow/dynamic-spec';
import {loadPatchEditorSchema} from '../../../../../../store/actions/flow/specs';
import {EditSpecDialog} from '../../EditSpecDialog/EditSpecDialog';
import {type DynamicSpecProps} from '../DynamicSpec';

import i18n from '../../i18n';

export function EditDynamicSpecPatchDialog({
    patch,
    withOwnership,
    withSchema,
    version,
    pipelinePath,
    settings,
    onUpdate,
    onClose,
}: {
    patch: FlowDynamicSpecPatch;
    withOwnership: boolean;
    withSchema: boolean;
    version: Int64;
    pipelinePath: string;
    settings: UnipikaSettings;
    onUpdate: DynamicSpecProps['onUpdate'];
    onClose: () => void;
}) {
    const [schema, setSchema] = React.useState<FlowDynamicSpecSchema>();
    React.useEffect(() => {
        if (!withSchema) return undefined;
        let active = true;
        loadPatchEditorSchema(pipelinePath).then((result) => {
            if (active) setSchema(result);
        });
        return () => {
            active = false;
        };
    }, [pipelinePath, withSchema]);
    const value = React.useMemo(() => dynamicSpecPatchDiff(patch), [patch]);
    const spec = React.useMemo(() => decodeDynamicSpecValue(value), [value]);

    return (
        <EditSpecDialog
            path={pipelinePath}
            name="dynamic specification"
            visible
            spec={spec}
            jsonSchema={schema}
            settings={settings}
            withComment
            requireComment
            allowCommentOnly
            ownership={withOwnership ? patch : undefined}
            initialComment={patch.comment ?? ''}
            title={i18n('title_update-patch')}
            specCaption={i18n('field_diff')}
            onClose={onClose}
            onSpecApply={(edited, {comment, ...ownership}) => {
                const encoded = encodeDynamicSpecValue(edited, value);
                const changes = isEqual_(value, encoded)
                    ? undefined
                    : dynamicSpecPatchChangesFromDiff(patch, encoded);
                if (changes && !changes.length) {
                    throw new Error(i18n('error_patch-changes'));
                }
                return onUpdate(patch.patch_id, changes, comment ?? '', version, ownership);
            }}
        />
    );
}
