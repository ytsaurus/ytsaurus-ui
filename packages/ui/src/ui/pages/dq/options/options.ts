import {
    type OptionDescription,
    type OptionsGroup,
} from '../../../containers/Dialog/df-dialog-utils';
import i18n from './i18n';

// The controller describes common options and resources. Application sections
// are opaque maps; read their explicit values from get_speclet, not defaults.
export function makeDqOptionGroups(groups: OptionsGroup[], rawSpeclet: unknown): OptionsGroup[] {
    if (!rawSpeclet || typeof rawSpeclet !== 'object' || Array.isArray(rawSpeclet)) {
        throw new Error(i18n('error_speclet-map'));
    }
    const speclet: Record<string, unknown> = {...rawSpeclet};
    const described = new Set(groups.flatMap(({options}) => options.map(({name}) => name)));
    const extraGroups: OptionsGroup[] = [
        {
            title: i18n('group_container'),
            hidden: false,
            options: [
                {name: 'enable_porto', type: 'string', choices: ['none', 'isolate', 'full']},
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
                {name: 'min_node_id', type: 'int64', min_value: 1},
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
            options: [{name: 'backend', type: 'yson'}],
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
        .filter(({options}) => options.length)
        .map((group) => ({
            ...group,
            options: group.options.map((option) => withCurrentValue(option, speclet[option.name])),
        }));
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
