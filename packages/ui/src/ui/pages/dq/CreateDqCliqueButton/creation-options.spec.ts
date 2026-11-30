jest.mock('./i18n', () => ({
    __esModule: true,
    default: (key: string) => key,
}));

import {makeDqCreateParams, mergeDqOptions, validateDqOptions} from './creation-options';

it('preserves deployment options while overriding nested application fields and replacing lists', () => {
    const defaults = {
        pool: 'batch',
        coordinator: {prefix: '//coord', proxy_address: 'proxy'},
        backend: {worker_capacity: 8, labels: ['old']},
        service: {monitoring_port: 31004},
    };
    const result = mergeDqOptions(defaults, {
        coordinator: {user: 'alice'},
        backend: {labels: [], worker_capacity: 0},
        scheduler: {enabled: false},
        disk_request: null,
    });
    expect(result).toEqual({
        pool: 'batch',
        coordinator: {prefix: '//coord', proxy_address: 'proxy', user: 'alice'},
        backend: {worker_capacity: 0, labels: []},
        service: {monitoring_port: 31004},
        scheduler: {enabled: false},
        disk_request: null,
    });
    expect(defaults.backend).toEqual({worker_capacity: 8, labels: ['old']});
    expect(defaults.coordinator).not.toHaveProperty('user');
});

it('sends nested identity and credentials separately without materializing omitted resources', () => {
    const result = makeDqCreateParams({
        alias: 'sample',
        options: {
            backend: {worker_capacity: 12},
            coordinator: {prefix: '//coord'},
            service: {log_level: 'DEBUG'},
        },
        user: 'alice',
        token: 'test-token',
        pool: 'batch',
        poolTrees: ['default'],
        start: true,
        count: 3,
    });
    expect(result).toEqual({
        alias: 'sample',
        secrets: {YT_TOKEN: 'test-token'},
        speclet_options: {
            backend: {worker_capacity: 12},
            coordinator: {prefix: '//coord', user: 'alice'},
            service: {log_level: 'DEBUG'},
            pool: 'batch',
            pool_trees: ['default'],
            instance_count: 3,
            active: true,
        },
    });
    expect(result.speclet_options).not.toHaveProperty('cpu_limit');
    expect(result.speclet_options).not.toHaveProperty('yt_user');
});

it('uses DQ resource names and does not activate a clique without a pool', () => {
    const result = makeDqCreateParams({
        alias: 'sample',
        options: {},
        user: 'root',
        token: 'test',
        poolTrees: ['default'],
        start: true,
        count: 2,
        cpu: 6,
        memory: 8 * 1024 ** 3,
    });
    expect(result.speclet_options).toMatchObject({
        cpu_limit: 6,
        memory_limit: 8 * 1024 ** 3,
        active: false,
    });
    expect(result.speclet_options).not.toHaveProperty('instance_cpu');
});

it.each([
    null,
    [],
    'text',
    {coordinator: {token: 'secret'}},
    {backend: {nested: [{yt_token_file: '/token'}]}},
    {$attributes: {secure_vault: {YT_TOKEN: 'secret'}}, $value: {}},
])('rejects non-map options and credentials anywhere in the configuration', (value) => {
    expect(() => validateDqOptions(value)).toThrow();
});

it('preserves an explicit null instead of merging old disk request fields back in', () => {
    expect(
        mergeDqOptions({disk_request: {account: 'old', disk_space: 100}}, {disk_request: null}),
    ).toEqual({disk_request: null});
});
