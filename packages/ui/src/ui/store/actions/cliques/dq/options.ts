import isEqual_ from 'lodash/isEqual';
import {isPlainObject} from '../../../../../shared/utils/toolkit';
import ypath from '../../../../common/thor/ypath';
import {
    type OptionDescription,
    type OptionsGroup,
} from '../../../../containers/Dialog/df-dialog-utils';
import i18n from './i18n';

const HIDDEN_OPTIONS = new Set([
    'min_node_id',
    'interconnect_port',
    'same_actor_ports',
    'enable_porto',
    'yt_prefix',
]);

// The controller describes common options and resources. Application sections
// are opaque maps; read their explicit values from get_speclet, not defaults.
export function makeDqOptionGroups(groups: OptionsGroup[], rawSpeclet: unknown): OptionsGroup[] {
    if (!isPlainObject(rawSpeclet)) {
        throw new Error(i18n('error_speclet-map'));
    }
    const speclet: Record<string, unknown> = {...rawSpeclet};
    const {worker_capacity, ...backendOptions} = readBackendOptions(speclet.backend);
    speclet.worker_capacity = worker_capacity;
    if (speclet.backend !== undefined) {
        speclet.backend = backendOptions;
    }
    const described = new Set(groups.flatMap(({options}) => options.map(({name}) => name)));
    const extraGroups: OptionsGroup[] = [
        {
            title: i18n('group_container'),
            hidden: false,
            options: [
                {name: 'set_container_cpu_limit', type: 'bool'},
                {name: 'use_tmpfs', type: 'bool'},
                {name: 'tmpfs_size', type: 'byte_count', min_value: 0},
                {name: 'scheduling_tag_filter', type: 'string'},
            ],
        },
        {
            title: i18n('group_layers'),
            hidden: false,
            options: [
                {name: 'operation_layers', type: 'yson'},
                {name: 'porto_layers', type: 'yson'},
            ],
        },
        {
            title: i18n('group_service'),
            hidden: false,
            options: [{name: 'service', type: 'yson'}],
        },
        {
            title: i18n('group_coordinator'),
            hidden: false,
            options: [
                {name: 'coordinator', type: 'yson'},
                {name: 'yt_proxy', type: 'string'},
            ],
        },
        {
            title: i18n('group_backend'),
            hidden: false,
            options: [
                {
                    name: 'worker_capacity',
                    type: 'uint64',
                    min_value: 1,
                    description: i18n('context_worker-capacity'),
                },
                {name: 'backend', type: 'yson'},
            ],
        },
        {
            title: i18n('group_scheduler'),
            hidden: false,
            options: [{name: 'scheduler', type: 'yson'}],
        },
        {
            title: i18n('group_environment'),
            hidden: false,
            options: [{name: 'extra_env', type: 'yson'}],
        },
        {
            title: i18n('group_runtime-data'),
            hidden: false,
            options: [
                {name: 'enable_runtime_data', type: 'bool'},
                {name: 'runtime_data_path', type: 'path'},
                {name: 'runtime_data_expiration_timeout', type: 'uint64', min_value: 0},
            ],
        },
    ];

    return [
        ...groups,
        ...extraGroups.map((group) => ({
            ...group,
            options: group.options.filter(({name}) => !described.has(name)),
        })),
    ]
        .map((group) => ({
            ...group,
            options: group.options
                .filter(({name}) => !HIDDEN_OPTIONS.has(name))
                .map((option) => withCurrentValue(option, speclet[option.name])),
        }))
        .filter(({options}) => options.length);
}

export function makeDqOptionChanges(
    changes: Record<string, unknown>,
    initialOptions: OptionsGroup[],
): Record<string, unknown> {
    const initialValues = Object.fromEntries(
        initialOptions.flatMap(({options}) =>
            options.map(({name, current_value}) => [name, current_value]),
        ),
    );
    const changedOptions = Object.fromEntries(
        Object.entries(changes).filter(
            ([name, value]) =>
                name === 'restart_on_speclet_change' || !isEqual_(value, initialValues[name]),
        ),
    );
    if (
        !Object.hasOwn(changedOptions, 'worker_capacity') &&
        !Object.hasOwn(changedOptions, 'backend')
    ) {
        return changedOptions;
    }

    const {worker_capacity, backend, ...result} = changedOptions;
    if (Object.hasOwn(changedOptions, 'worker_capacity')) {
        result['backend/worker_capacity'] = worker_capacity;
    }
    if (Object.hasOwn(changedOptions, 'backend')) {
        const updatedBackend = readBackendOptions(backend);
        if (Object.hasOwn(updatedBackend, 'worker_capacity')) {
            throw new Error(i18n('error_worker-capacity-use-field'));
        }
        // edit_options applies nested paths to the current speclet atomically.
        // Send only changed fields, preserving concurrent edits to their siblings.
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
                    result[optionPath] = value;
                }
            }
        };
        addChanges(readBackendOptions(initialValues.backend), updatedBackend, 'backend');
    }
    return result;
}

function isMap(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readBackendOptions(value: unknown): Record<string, unknown> {
    if (value === undefined || value === null) {
        return {};
    }
    if (!isMap(value)) {
        throw new Error(i18n('error_backend-map'));
    }
    return {...value};
}

function withCurrentValue(option: OptionDescription, value: unknown): OptionDescription {
    switch (option.type) {
        case 'yson':
            return {...option, current_value: value};
        case 'bool':
            return {...option, current_value: typeof value === 'boolean' ? value : undefined};
        case 'int64':
        case 'uint64':
        case 'byte_count':
            return {...option, current_value: typeof value === 'number' ? value : undefined};
        case 'pool_trees':
            return {
                ...option,
                current_value: Array.isArray(value)
                    ? value.filter((item): item is string => typeof item === 'string')
                    : undefined,
            };
        default:
            return {...option, current_value: typeof value === 'string' ? value : undefined};
    }
}
