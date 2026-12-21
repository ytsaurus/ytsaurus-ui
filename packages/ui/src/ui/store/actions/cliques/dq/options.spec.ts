jest.mock('./i18n', () => ({
    __esModule: true,
    default: (key: string) => key,
}));

import {type OptionsGroup} from '../../../../containers/Dialog/utils';
import {makeDqOptionChanges} from './options';

// DescribeOptions returns full application maps and separate controls for common fields.
const groups: OptionsGroup[] = [
    {
        title: 'Resources',
        hidden: false,
        options: [{name: 'worker_capacity', type: 'int64', min_value: 1, current_value: 5}],
    },
    {
        title: 'Backend',
        hidden: true,
        options: [
            {
                name: 'backend',
                type: 'yson',
                current_value: {
                    worker_capacity: 5,
                    cache_size: 4096,
                    future: {enabled: false, limits: [0, 3]},
                },
            },
            {name: 'backend/cache_size', type: 'byte_count', current_value: 4096},
        ],
    },
];

describe('makeDqOptionChanges', () => {
    it('sets or clears worker capacity without replacing the backend map', () => {
        expect(makeDqOptionChanges({worker_capacity: 12}, groups)).toEqual({
            'backend/worker_capacity': 12,
        });
        expect(makeDqOptionChanges({worker_capacity: undefined}, groups)).toStrictEqual({
            'backend/worker_capacity': undefined,
        });
    });

    it('does not resend unchanged JSON values or arrays when changing capacity', () => {
        expect(
            makeDqOptionChanges(
                {
                    worker_capacity: 8,
                    backend: {
                        worker_capacity: 5,
                        cache_size: 4096,
                        future: {enabled: false, limits: [0, 3]},
                    },
                    operation_layers: ['//layers/base'],
                },
                [
                    ...groups,
                    {
                        title: 'General',
                        hidden: false,
                        options: [
                            {
                                name: 'operation_layers',
                                type: 'yson',
                                current_value: ['//layers/base'],
                            },
                        ],
                    },
                ],
            ),
        ).toEqual({'backend/worker_capacity': 8});
    });

    it('patches backend JSON with the worker capacity already present in its current value', () => {
        expect(
            makeDqOptionChanges(
                {
                    backend: {
                        worker_capacity: 5,
                        cache_size: 0,
                        future: {enabled: true, limits: [0, 3]},
                    },
                },
                groups,
            ),
        ).toEqual({'backend/cache_size': 0, 'backend/future/enabled': true});
        expect(makeDqOptionChanges({backend: undefined}, groups)).toStrictEqual({
            'backend/worker_capacity': undefined,
            'backend/cache_size': undefined,
            'backend/future': undefined,
        });
    });

    it('gives dedicated controls precedence over the same fields changed in JSON', () => {
        const backend = {worker_capacity: 7, cache_size: 0};
        const fields = {worker_capacity: 12, 'backend/cache_size': undefined};
        const expected = {
            'backend/worker_capacity': 12,
            'backend/cache_size': undefined,
            'backend/future': undefined,
        };
        expect(makeDqOptionChanges({backend, ...fields}, groups)).toStrictEqual(expected);
        expect(makeDqOptionChanges({...fields, backend}, groups)).toStrictEqual(expected);
    });

    it.each(['service', 'coordinator', 'backend', 'scheduler'])(
        'preserves unchanged nested fields when editing %s JSON',
        (section) => {
            const options: OptionsGroup[] = [
                {
                    title: section,
                    hidden: true,
                    options: [
                        {
                            name: section,
                            type: 'yson',
                            current_value: {nested: {keep: 'unchanged', remove: 1}, old: true},
                        },
                    ],
                },
            ];
            expect(
                makeDqOptionChanges(
                    {[section]: {nested: {keep: 'unchanged', add: false}}},
                    options,
                ),
            ).toStrictEqual({
                [`${section}/nested/remove`]: undefined,
                [`${section}/nested/add`]: false,
                [`${section}/old`]: undefined,
            });
        },
    );

    it('adds new JSON maps and replaces arrays as whole values', () => {
        expect(
            makeDqOptionChanges({coordinator: {new_option: false}, operation_layers: []}, []),
        ).toEqual({'coordinator/new_option': false, operation_layers: []});
    });

    it.each([undefined, null])('stores a new empty JSON section with current value %p', (value) => {
        const options: OptionsGroup[] = [
            {
                title: 'Service',
                hidden: true,
                options: [{name: 'service', type: 'yson', current_value: value}],
            },
        ];
        expect(makeDqOptionChanges({service: {}}, options)).toEqual({service: {}});
    });

    it('stores a new empty nested JSON map', () => {
        expect(makeDqOptionChanges({service: {nested: {}}}, [])).toEqual({
            'service/nested': {},
        });
    });

    it('keeps empty sections unless a dedicated control creates the same section', () => {
        const changes = {backend: {}, service: {}, worker_capacity: 12};
        const expected = {service: {}, 'backend/worker_capacity': 12};
        expect(makeDqOptionChanges(changes, [])).toEqual(expected);
        expect(makeDqOptionChanges({worker_capacity: 12, backend: {}, service: {}}, [])).toEqual(
            expected,
        );
    });

    it.each(['service', 'coordinator', 'scheduler'])(
        'removes existing fields when the %s section is cleared',
        (section) => {
            const options: OptionsGroup[] = [
                {
                    title: section,
                    hidden: true,
                    options: [
                        {
                            name: section,
                            type: 'yson',
                            current_value: {enabled: true, nested: {value: 1}},
                        },
                    ],
                },
            ];
            expect(makeDqOptionChanges({[section]: undefined}, options)).toStrictEqual({
                [`${section}/enabled`]: undefined,
                [`${section}/nested`]: undefined,
            });
        },
    );

    it('escapes special characters in JSON keys', () => {
        const options: OptionsGroup[] = [
            {
                title: 'Backend',
                hidden: true,
                options: [
                    {name: 'backend', type: 'yson', current_value: {'a/b': {'@value': false}}},
                ],
            },
        ];
        expect(makeDqOptionChanges({backend: {'a/b': {'@value': true}}}, options)).toEqual({
            'backend/a\\/b/\\@value': true,
        });
    });

    it.each([[], true, 42, 'backend'])(
        'rejects a non-map backend before sending changes: %p',
        (backend) => {
            expect(() => makeDqOptionChanges({backend}, groups)).toThrow('error_backend-map');
        },
    );

    it.each([undefined, false, true])(
        'keeps restart_on_speclet_change in option updates: %p',
        (restart) => {
            expect(makeDqOptionChanges({restart_on_speclet_change: restart}, [])).toStrictEqual({
                restart_on_speclet_change: restart,
            });
        },
    );
});
