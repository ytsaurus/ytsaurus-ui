jest.mock('./i18n', () => ({
    __esModule: true,
    default: (key: string) => key,
}));

import {type OptionsGroup} from '../../../../containers/Dialog/df-dialog-utils';
import {makeDqOptionChanges, makeDqOptionGroups} from './options';

describe('makeDqOptionGroups', () => {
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
        const {backend, ...otherOptions} = speclet;
        for (const [name, value] of Object.entries(otherOptions)) {
            expect(options.find((item) => item.name === name)?.current_value).toEqual(value);
        }
        expect(options.find(({name}) => name === 'backend')?.current_value).toEqual({
            future_option: backend.future_option,
        });
        const capacity = options.find(({name}) => name === 'worker_capacity');
        expect(capacity).toMatchObject({type: 'uint64', min_value: 1, current_value: 12});
        expect(speclet.backend.worker_capacity).toBe(12);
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
                current_value: {},
            },
        ]);
        for (const name of ['service', 'coordinator', 'backend', 'scheduler']) {
            expect(options.find((item) => item.name === name)?.type).toBe('yson');
        }
        expect(result.every((group) => group.options.length > 0)).toBe(true);
    });

    it('hides implementation settings even if the controller describes them', () => {
        const removed = [
            'min_node_id',
            'interconnect_port',
            'same_actor_ports',
            'enable_porto',
            'yt_prefix',
        ];
        const groups: OptionsGroup[] = [
            {
                title: 'Internal settings',
                hidden: false,
                options: removed.map((name) => ({name, type: 'string'})),
            },
            {
                title: 'General',
                hidden: false,
                options: [{name: 'network_project', type: 'string'}],
            },
        ];
        const result = makeDqOptionGroups(groups, {
            min_node_id: 100,
            interconnect_port: 19003,
            same_actor_ports: false,
            enable_porto: 'full',
            yt_prefix: '//sys/dq',
            network_project: 'dq-network',
        });
        const names = result.flatMap(({options}) => options.map(({name}) => name));
        expect(names).toContain('network_project');
        expect(names.filter((name) => removed.includes(name))).toEqual([]);
        expect(result.some(({title}) => title === 'Internal settings')).toBe(false);
        expect(makeDqOptionChanges({network_project: 'another-network'}, result)).toEqual({
            network_project: 'another-network',
        });
    });
});

describe('makeDqOptionChanges', () => {
    it('updates or clears only worker capacity, preserving concurrent backend edits', () => {
        const backend = {worker_capacity: 12, future_option: {enabled: false, limits: [0, 3]}};
        const initial = makeDqOptionGroups([], {backend});
        expect(makeDqOptionChanges({worker_capacity: 24}, initial)).toEqual({
            'backend/worker_capacity': 24,
        });
        expect(makeDqOptionChanges({worker_capacity: undefined}, initial)).toEqual({
            'backend/worker_capacity': undefined,
        });
        expect(backend.worker_capacity).toBe(12);
    });

    it('does not resend unchanged JSON sections when editing worker capacity', () => {
        const initial = makeDqOptionGroups([], {
            backend: {worker_capacity: 4},
            service: {log_level: 'INFO'},
            operation_layers: ['//layers/base'],
        });
        expect(
            makeDqOptionChanges(
                {
                    worker_capacity: 8,
                    backend: {},
                    service: {log_level: 'INFO'},
                    operation_layers: ['//layers/base'],
                },
                initial,
            ),
        ).toEqual({'backend/worker_capacity': 8});
        expect(makeDqOptionChanges({service: {log_level: 'DEBUG'}}, initial)).toEqual({
            service: {log_level: 'DEBUG'},
        });
    });

    it('edits backend JSON without overwriting capacity or unchanged nested settings', () => {
        const initial = makeDqOptionGroups([], {
            backend: {worker_capacity: 5, limits: {cpu: 4, memory: 1024}, old_option: true},
        });
        expect(
            makeDqOptionChanges(
                {backend: {limits: {cpu: 8, memory: 1024}, new_option: false}},
                initial,
            ),
        ).toEqual({
            'backend/limits/cpu': 8,
            'backend/old_option': undefined,
            'backend/new_option': false,
        });
        expect(makeDqOptionChanges({backend: undefined}, initial)).toEqual({
            'backend/limits': undefined,
            'backend/old_option': undefined,
        });
        expect(
            makeDqOptionChanges({backend: {new_option: false}, worker_capacity: 10}, initial),
        ).toEqual({
            'backend/worker_capacity': 10,
            'backend/limits': undefined,
            'backend/old_option': undefined,
            'backend/new_option': false,
        });
    });

    it('escapes backend keys in nested edits', () => {
        const initial = makeDqOptionGroups([], {backend: {'a/b': {'@value': false}}});
        expect(makeDqOptionChanges({backend: {'a/b': {'@value': true}}}, initial)).toEqual({
            'backend/a\\/b/\\@value': true,
        });
    });

    it('adds explicit capacity and removes its override to restore controller defaults', () => {
        expect(makeDqOptionChanges({worker_capacity: 8}, makeDqOptionGroups([], {}))).toEqual({
            'backend/worker_capacity': 8,
        });
        expect(
            makeDqOptionChanges(
                {worker_capacity: undefined},
                makeDqOptionGroups([], {backend: {worker_capacity: 8}}),
            ),
        ).toEqual({'backend/worker_capacity': undefined});
        expect(makeDqOptionChanges({}, makeDqOptionGroups([], {}))).toEqual({});
    });

    it.each([{backend: []}, {backend: true}, {backend: 42}, {backend: 'backend'}])(
        'rejects a non-map backend instead of discarding its value: %p',
        ({backend}) => {
            expect(() => makeDqOptionChanges({backend}, makeDqOptionGroups([], {}))).toThrow(
                'error_backend-map',
            );
        },
    );

    it('directs changes to worker_capacity in the JSON editor to the dedicated field', () => {
        expect(() =>
            makeDqOptionChanges(
                {backend: {worker_capacity: 9}},
                makeDqOptionGroups([], {backend: {worker_capacity: 5}}),
            ),
        ).toThrow('error_worker-capacity-use-field');
    });

    it.each([undefined, false, true])(
        'keeps restart_on_speclet_change in option updates: %p',
        (restart) => {
            const groups: OptionsGroup[] = [
                {
                    title: 'General',
                    hidden: false,
                    options: [
                        {name: 'restart_on_speclet_change', type: 'bool', default_value: true},
                    ],
                },
            ];
            const preparedGroups = makeDqOptionGroups(groups, {
                ...(restart === undefined ? {} : {restart_on_speclet_change: restart}),
            });
            expect(
                makeDqOptionChanges({restart_on_speclet_change: restart}, preparedGroups),
            ).toStrictEqual({restart_on_speclet_change: restart});
        },
    );
});
