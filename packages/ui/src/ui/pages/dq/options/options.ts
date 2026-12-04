import {
    type OptionDescription,
    type OptionsGroup,
} from '../../../containers/Dialog/df-dialog-utils';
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
    if (!rawSpeclet || typeof rawSpeclet !== 'object' || Array.isArray(rawSpeclet)) {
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
                {
                    name: 'set_container_cpu_limit',
                    type: 'bool',
                    allowDefault: true,
                    description: i18n('context_controller-default'),
                },
                {
                    name: 'use_tmpfs',
                    type: 'bool',
                    allowDefault: true,
                    description: i18n('context_controller-default'),
                },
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
                {
                    name: 'enable_runtime_data',
                    type: 'bool',
                    allowDefault: true,
                    description: i18n('context_controller-default'),
                },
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
    if (!Object.hasOwn(changes, 'worker_capacity') && !Object.hasOwn(changes, 'backend')) {
        return changes;
    }

    const initial = Object.fromEntries(
        initialOptions.flatMap(({options}) =>
            options.map(({name, current_value}) => [name, current_value]),
        ),
    );
    const {worker_capacity: changedCapacity, ...result} = changes;
    const backend = {
        ...readBackendOptions(
            Object.hasOwn(changes, 'backend') ? changes.backend : initial.backend,
        ),
    };
    if (Object.hasOwn(backend, 'worker_capacity')) {
        throw new Error(i18n('error_worker-capacity-use-field'));
    }
    const workerCapacity = Object.hasOwn(changes, 'worker_capacity')
        ? changedCapacity
        : initial.worker_capacity;
    if (workerCapacity !== undefined) {
        backend.worker_capacity = workerCapacity;
    }
    // edit_options replaces top-level sections, so send all remaining backend overrides.
    result.backend = Object.keys(backend).length ? backend : undefined;
    return result;
}

function readBackendOptions(value: unknown): Record<string, unknown> {
    if (value === undefined || value === null) {
        return {};
    }
    if (typeof value !== 'object' || Array.isArray(value)) {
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
