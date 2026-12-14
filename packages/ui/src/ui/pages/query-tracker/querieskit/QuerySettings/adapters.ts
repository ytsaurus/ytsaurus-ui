import type {QueryAttributesEditorProps} from '@gravity-ui/querieskit/modules/QueryAttributesEditor';

import type {DraftQuery} from '../../../../types/query-tracker/api';
import {formValidator} from '../../QuerySettingsButton/formValidator';

export function getQueryAttributesEditorProps(
    settings: DraftQuery['settings'],
    onChange: (settings: DraftQuery['settings']) => void,
): QueryAttributesEditorProps<unknown> {
    return {
        items: Object.entries(settings ?? {}).map(([key, value]) => ({id: key, key, value})),
        attributeCodec: {
            format: (value) => (typeof value === 'string' ? value : (JSON.stringify(value) ?? '')),
            parse: (text) => ({value: text}),
        },
        checkDuplicateAttributeKeys: true,
        validateAttribute: ({key, value}) => {
            const errors = formValidator(key, String(value));

            return {key: errors.name, value: errors.value};
        },
        getAttributePermissions: ({key}) => {
            const canEdit = key !== 'cluster' && key !== 'clique';

            return {canEditKey: canEdit, canEditValue: canEdit, canRemove: key !== 'cluster'};
        },
        onChange: (items) => {
            onChange(Object.fromEntries(items.map(({key, value}) => [key, value])));
        },
    };
}
