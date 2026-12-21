import isEqual_ from 'lodash/isEqual';
import ypath from '../../../../common/thor/ypath';
import {type OptionsGroup} from '../../../../containers/Dialog/utils';
import i18n from './i18n';

export function makeDqOptionChanges(
    changes: Record<string, unknown>,
    initialOptions: OptionsGroup[],
): Record<string, unknown> {
    const initialValues = Object.fromEntries(
        initialOptions.flatMap(({options}) =>
            options.map(({name, current_value}) => [name, current_value]),
        ),
    );
    const jsonChanges: Record<string, unknown> = {};
    const fieldChanges: Record<string, unknown> = {};
    const emptyMaps: string[] = [];

    // Patch only changed JSON fields, preserving concurrent edits to their siblings.
    const addChanges = (
        before: Record<string, unknown>,
        after: Record<string, unknown>,
        path: string,
    ) => {
        for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
            const oldValue = Object.hasOwn(before, key) ? before[key] : undefined;
            const value = Object.hasOwn(after, key) ? after[key] : undefined;
            if (isEqual_(oldValue, value)) {
                continue;
            }
            const optionPath = `${path}/${ypath.YPath.escapeSpecialCharacters(key)}`;
            if (isMap(oldValue) && isMap(value)) {
                addChanges(oldValue, value, optionPath);
            } else {
                jsonChanges[optionPath] = value;
            }
        }
    };

    for (const [name, value] of Object.entries(changes)) {
        const oldValue = initialValues[name];
        if (name !== 'restart_on_speclet_change' && isEqual_(value, oldValue)) {
            continue;
        }
        if (name === 'backend' && value !== undefined && value !== null && !isMap(value)) {
            throw new Error(i18n('error_backend-map'));
        }
        if (isMap(value) && !isMap(oldValue) && Object.keys(value).length === 0) {
            emptyMaps.push(name);
        } else if (isMap(value) || ((value === undefined || value === null) && isMap(oldValue))) {
            addChanges(isMap(oldValue) ? oldValue : {}, value ?? {}, name);
        } else {
            // DescribeOptions keeps this alias for compatibility with existing clients.
            fieldChanges[name === 'worker_capacity' ? 'backend/worker_capacity' : name] = value;
        }
    }

    // Dedicated controls take precedence when the same field is also edited in JSON.
    const result = {...jsonChanges, ...fieldChanges};
    const paths = Object.keys(result);
    for (const name of emptyMaps) {
        // A nested patch already creates its parent; do not overwrite it with an empty map.
        if (!paths.some((path) => path.startsWith(`${name}/`))) {
            result[name] = {};
        }
    }
    return result;
}

function isMap(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
