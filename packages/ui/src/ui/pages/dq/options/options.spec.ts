jest.mock('./i18n', () => ({
    __esModule: true,
    default: (key: string) => key,
}));

import {
    type OptionsGroup,
    descriptionToDialogField,
} from '../../../containers/Dialog/df-dialog-utils';
import {makeDqOptionGroups} from './options';

it('keeps explicit overrides separate from controller defaults and preserves nested fields', () => {
    const groups: OptionsGroup[] = [
        {
            title: 'Resources',
            hidden: false,
            options: [{name: 'cpu_limit', type: 'int64', current_value: 8, default_value: 8}],
        },
    ];
    const speclet = {
        backend: {worker_capacity: 12, future_option: {enabled: false, limits: [0, 3]}},
        operation_layers: [],
        use_tmpfs: false,
        tmpfs_size: 0,
    };
    const options = makeDqOptionGroups(groups, speclet).flatMap((group) => group.options);
    expect(options.find(({name}) => name === 'cpu_limit')).toEqual({
        name: 'cpu_limit',
        type: 'int64',
        default_value: 8,
        current_value: undefined,
    });
    for (const [name, value] of Object.entries(speclet)) {
        expect(options.find((item) => item.name === name)?.current_value).toEqual(value);
    }
    expect(groups[0].options[0].current_value).toBe(8);
});

it('uses JSON controls for each application section without duplicating controller descriptors', () => {
    const groups: OptionsGroup[] = [
        {
            title: 'Controller backend',
            hidden: false,
            options: [{name: 'backend', type: 'yson', description: 'From controller'}],
        },
    ];
    const result = makeDqOptionGroups(groups, {backend: {worker_capacity: 5}});
    const options = result.flatMap((group) => group.options);
    expect(options.filter(({name}) => name === 'backend')).toEqual([
        {
            name: 'backend',
            type: 'yson',
            description: 'From controller',
            current_value: {worker_capacity: 5},
        },
    ]);
    for (const name of ['service', 'coordinator', 'backend', 'scheduler']) {
        expect(options.find((item) => item.name === name)?.type).toBe('yson');
    }
    expect(result.every((group) => group.options.length > 0)).toBe(true);
});

it('distinguishes inherited boolean settings from explicit false and true', () => {
    const groups = makeDqOptionGroups([], {});
    const option = groups
        .flatMap(({options}) => options)
        .find(({name}) => name === 'enable_runtime_data');
    if (!option) {
        throw new Error('Runtime data option is missing');
    }
    const {converter} = descriptionToDialogField(option, {
        allowEdit: true,
        unipikaSettings: {},
        defaultPoolTree: 'default',
    });
    expect(converter.fromFieldValue(converter.toFieldValue(undefined))).toBeUndefined();
    expect(converter.fromFieldValue(converter.toFieldValue(false))).toBe(false);
    expect(converter.fromFieldValue(converter.toFieldValue(true))).toBe(true);
    expect(converter.fromFieldValue([])).toBeUndefined();
});
