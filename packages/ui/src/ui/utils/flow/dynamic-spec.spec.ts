import {
    decodeDynamicSpecValue,
    dynamicSpecEdits,
    dynamicSpecFieldAllowsRemoval,
    dynamicSpecPatchChangesFromDiff,
    dynamicSpecPatchDiff,
    dynamicSpecPatchFragment,
    dynamicSpecPath,
    dynamicSpecPathParts,
    dynamicSpecSource,
    encodeDynamicSpecValue,
    formatDynamicSpecFragment,
    toDynamicSpecPatchChange,
} from './dynamic-spec';

describe('dynamic spec blame', () => {
    const parent = {patch_id: '9223372036854775806', timestamp: '2026-11-02T15:55:23Z'};
    const child = {patch_id: '9223372036854775807', timestamp: '2026-11-02T15:56:23Z'};
    const blame = {
        '/computations/noop/options': parent,
        '/computations/noop/options/limit': child,
        '/computations/noop/batch_duration': child,
    };

    it('round-trips dollar-prefixed names between the schema editor and YT', () => {
        const original = {$$worker: {$$key: 1}};
        expect(decodeDynamicSpecValue(original, true)).toEqual({$worker: {$key: 1}});
        const updated = encodeDynamicSpecValue({$worker: {$key: 2, $new: 3}}, original, true);
        expect(updated).toEqual({$$worker: {$$key: 2, $$new: 3}});
        expect(dynamicSpecEdits(original, updated)).toEqual([
            {path: ['$worker', '$key'], value: 2},
            {path: ['$worker', '$new'], value: 3},
        ]);
    });

    it('selects the nearest enclosing patch without converting its ID', () => {
        expect(dynamicSpecSource(blame, ['computations', 'noop', 'options', 'limit'])).toBe(child);
        expect(dynamicSpecSource(blame, ['computations', 'noop', 'options', 'other'])).toBe(parent);
        expect(dynamicSpecSource(blame, ['computations', 'noop', 'options'])).toBe(parent);
    });

    it('does not attribute ancestors or unchanged siblings to a point patch', () => {
        for (const path of [
            [],
            ['computations'],
            ['computations', 'noop'],
            ['computations', 'noop', 'max_rows_per_batch'],
        ]) {
            expect(dynamicSpecSource(blame, path)).toBeUndefined();
        }
    });

    it('matches escaped keys and ignores prototype properties', () => {
        const path = ['computations', 'a/b', 'key\\name', '@limit'];
        expect(dynamicSpecSource({[dynamicSpecPath(path)]: parent}, path)).toBe(parent);
        expect(
            dynamicSpecSource(Object.create({'/computations': parent}), ['computations']),
        ).toBeUndefined();
    });
});

describe('dynamic spec patch JSON', () => {
    const patch = {
        patch_id: 1,
        timestamp: '2026-11-02T15:55:23Z',
        changes: [
            {path: '/computations/noop/batch_duration', value: 1001},
            {
                path: '/computations/noop/max_rows_per_batch',
                value: {$type: 'uint64', $value: '18446744073709551615'},
            },
        ],
    };
    it('groups paths and preserves typed large values without mutating the patch', () => {
        const original = structuredClone(patch);
        expect(dynamicSpecPatchDiff(patch)).toEqual({
            computations: {
                noop: {
                    batch_duration: 1001,
                    max_rows_per_batch: patch.changes[1].value,
                },
            },
        });
        expect(patch).toEqual(original);
    });
    it('supports escaped and prototype-named keys as literal paths', () => {
        const diff = dynamicSpecPatchDiff({
            ...patch,
            changes: [{path: '/__proto__/a\\/b', value: 3}],
        });
        expect(Object.getPrototypeOf(diff)).toBeNull();
        expect(Object.getOwnPropertyDescriptor(diff, '__proto__')?.value).toEqual({'a/b': 3});
    });
});

describe('dynamic spec patch fragments', () => {
    it('keeps unchanged YSON lines when adding the first or last selected field', () => {
        const {before, after} = dynamicSpecPatchFragment(
            {nested: {other: 3}, first: null},
            {
                patch_id: 1,
                timestamp: '',
                changes: [
                    {path: '/nested/new', value: true},
                    {path: '/first', value: null},
                    {path: '/z', value: 4},
                ],
            },
        );
        const settings = {asHTML: false, format: 'yson'};
        expect(formatDynamicSpecFragment(before, settings)).toBe(`{
  "first" = #;
  "nested" = {
  };
}`);
        expect(formatDynamicSpecFragment(after, settings)).toBe(`{
  "first" = #;
  "nested" = {
    "new" = %true;
  };
  "z" = 4;
}`);
    });

    it('renders literal dollar-prefixed keys and attributed YSON nodes', () => {
        const {before, after} = dynamicSpecPatchFragment(
            {options: {$$type: {$attributes: {unit: 'ms'}, $value: 1}}},
            {
                patch_id: 1,
                timestamp: '',
                changes: [{path: '/options/$type', value: {$$threshold: 2}}],
            },
        );
        const settings = {asHTML: false, format: 'yson'};
        expect(formatDynamicSpecFragment(before, settings)).toMatch(
            /"\$type" = <\s*"unit"\s*=\s*"ms"\s*>\s*1;/,
        );
        expect(formatDynamicSpecFragment(after, settings)).toContain('"$threshold" = 2;');
    });

    it('keeps newlines and leading spaces inside YSON strings visible in a line diff', () => {
        const settings = {escapeWhitespace: false};
        expect(formatDynamicSpecFragment({text: 'a\nb'}, settings)).toBe(
            '{\n  "text" = "a\\nb";\n}',
        );
        expect(formatDynamicSpecFragment({text: 'a\n b'}, settings)).toBe(
            '{\n  "text" = "a\\n b";\n}',
        );
    });

    it('compares only the selected fields and preserves typed values and entities', () => {
        const oldLimit = {$type: 'uint64', $value: '18446744073709551615'};
        const base = {nested: {'a/b': oldLimit, ignored: true}, replace: {old: 2}};
        const patch = {
            patch_id: 1,
            timestamp: '',
            changes: [
                {path: dynamicSpecPath(['nested', 'a/b']), value: null},
                {path: '/replace', value: [1, 2]},
                {path: '/__proto__/added', value: false},
            ],
        };
        expect(dynamicSpecPatchFragment(base, patch)).toEqual({
            before: {nested: {'a/b': oldLimit}, replace: {old: 2}},
            after: {nested: {'a/b': null}, replace: [1, 2], ['__proto__']: {added: false}},
        });
        expect(base.nested['a/b']).toBe(oldLimit);
    });
});

describe('dynamic spec patch editing', () => {
    const patch = {
        patch_id: '9007199254740993',
        timestamp: '2026-11-02T15:55:23Z',
        changes: [{path: '/computations/noop', value: {batch_duration: 1001, limit: 10000}}],
    };
    it('preserves map replacement boundaries and sibling fields', () => {
        expect(
            dynamicSpecPatchChangesFromDiff(patch, {
                computations: {noop: {batch_duration: 1002, limit: 10000}},
            }),
        ).toEqual([{path: ['computations', 'noop'], value: {batch_duration: 1002, limit: 10000}}]);
        expect(patch.changes[0].value.batch_duration).toBe(1001);
    });
    it('preserves a null patch value when editing a sibling, and allows assigning a value again', () => {
        const removal = {path: '/optional', value: null} as const;
        const mixed = {...patch, changes: [removal, {path: '/count', value: 1}]};
        const diff = dynamicSpecPatchDiff(mixed);
        expect(diff).toEqual({optional: null, count: 1});
        expect(
            dynamicSpecPatchChangesFromDiff(mixed, {...diff, count: 2}).map(
                toDynamicSpecPatchChange,
            ),
        ).toEqual([removal, {path: '/count', value: 2}]);
        expect(
            dynamicSpecPatchChangesFromDiff(mixed, {optional: 5}).map(toDynamicSpecPatchChange),
        ).toEqual([{path: '/optional', value: 5}]);
    });

    it('round-trips escaped YPath keys', () => {
        const parts = ['computations', 'a/b', 'key\\name', '@value'];
        expect(dynamicSpecPathParts(dynamicSpecPath(parts))).toEqual(parts);
    });
    it.each([null, 42, [], {}])('rejects an empty or non-map diff (%j)', (diff) => {
        expect(dynamicSpecPatchChangesFromDiff(patch, diff)).toEqual([]);
    });
    it('preserves Unicode, binary siblings and exact typed uint64 values', () => {
        const rawKey = Buffer.from('Квота').toString('latin1');
        const original = {
            [rawKey]: Buffer.from('Причина 😊').toString('latin1'),
            binary: '\xff',
            limit: {$type: 'uint64', $value: '18446744073709551615'},
            changed: 1,
        };
        const decoded = decodeDynamicSpecValue(original) as Record<string, unknown>;
        expect(decoded.Квота).toBe('Причина 😊');
        expect(encodeDynamicSpecValue({...decoded, changed: 2}, original)).toEqual({
            ...original,
            changed: 2,
        });
        expect(encodeDynamicSpecValue(decoded, original)).toBe(original);
    });
});

describe('root dynamic spec diff', () => {
    it('groups multiple edits without including unchanged effective patches or siblings', () => {
        const before = {
            computations: {noop: {batch_duration: 1002, max_rows_per_batch: 2000}},
            controller: {limit: 4},
        };
        const after = {
            computations: {noop: {batch_duration: 1003, max_rows_per_batch: 2000}},
            controller: {limit: 5},
        };
        expect(dynamicSpecEdits(before, after)).toEqual([
            {path: ['computations', 'noop', 'batch_duration'], value: 1003},
            {path: ['controller', 'limit'], value: 5},
        ]);
        expect(before.computations.noop.max_rows_per_batch).toBe(2000);
    });
    it('preserves typed integers, UTF8 text and unchanged annotated values', () => {
        const integer = {$type: 'int64', $value: '9223372036854775807'};
        const unsigned = {$type: 'uint64', $value: '18446744073709551615'};
        const before = {stable: integer, limit: integer, title: 'ascii'};
        const human = {
            ...(decodeDynamicSpecValue(before) as typeof before),
            limit: unsigned,
            title: 'Причина',
        };
        const after = encodeDynamicSpecValue(human, before);
        expect(dynamicSpecEdits(before, after)).toEqual([
            {path: ['limit'], value: unsigned},
            {path: ['title'], value: encodeDynamicSpecValue('Причина', 'ascii')},
        ]);
    });
    it.each([{}, {computations: {}}])('records the path of a removed map or field: %j', (after) => {
        expect(dynamicSpecEdits({computations: {noop: {limit: 4}}}, after)).toEqual([
            {
                path: Object.keys(after).length ? ['computations', 'noop'] : ['computations'],
                value: undefined,
            },
        ]);
    });
    it('encodes both a deleted key and an explicit null as a YSON entity', () => {
        const changes = dynamicSpecEdits({'a/b': 1, keep: 2}, {keep: null});
        expect(changes.map(toDynamicSpecPatchChange)).toEqual([
            {path: '/a\\/b', value: null},
            {path: '/keep', value: null},
        ]);
    });
    it('treats an edited list as one Set and detects lifecycle changes explicitly', () => {
        expect(
            dynamicSpecEdits(
                {names: ['a'], target_state: 'working'},
                {names: ['a', 'b'], target_state: 'paused'},
            ),
        ).toEqual([
            {path: ['names'], value: ['a', 'b']},
            {path: ['target_state'], value: 'paused'},
        ]);
    });
    it('returns no changes for identical values', () => {
        expect(dynamicSpecEdits({a: {b: 2}}, {a: {b: 2}})).toEqual([]);
    });
});

describe('dynamic spec removal schema', () => {
    it('resets a field under a computation whose name starts with a dollar', () => {
        const [change] = dynamicSpecEdits(
            {computations: {$$worker: {limit: 64}}},
            {computations: {$$worker: {}}},
        );
        const schema = {
            properties: {
                computations: {
                    properties: {$worker: {properties: {limit: {'x-flow-removable': true}}}},
                },
            },
        };
        expect(dynamicSpecFieldAllowsRemoval(schema, change.path)).toBe(true);
        expect(toDynamicSpecPatchChange(change)).toEqual({
            path: '/computations/$worker/limit',
            value: null,
        });
    });
    it('combines dictionary fields and the registered parameters for each computation', () => {
        const removable = {'x-flow-removable': true};
        const schema = {
            properties: {
                computations: {
                    additionalProperties: {
                        anyOf: [{properties: {max_keys_per_batch: removable}}, {type: 'null'}],
                    },
                },
            },
            allOf: [
                {
                    properties: {
                        computations: {
                            properties: {
                                'a/b': {
                                    properties: {parameters: {allOf: [{$ref: '#/definitions/0'}]}},
                                },
                            },
                        },
                    },
                },
            ],
            definitions: {'0': {properties: {limit: removable}}},
        };
        expect(
            dynamicSpecFieldAllowsRemoval(schema, ['computations', 'a/b', 'max_keys_per_batch']),
        ).toBe(true);
        expect(
            dynamicSpecFieldAllowsRemoval(schema, ['computations', 'a/b', 'parameters', 'limit']),
        ).toBe(true);
        expect(
            dynamicSpecFieldAllowsRemoval(schema, ['computations', 'other', 'parameters', 'limit']),
        ).toBe(false);
        expect(
            dynamicSpecFieldAllowsRemoval(schema, ['computations', 'a/b', 'max_rows_per_batch']),
        ).toBe(false);
        expect(dynamicSpecFieldAllowsRemoval(schema, ['__proto__'])).toBe(false);
    });
});
