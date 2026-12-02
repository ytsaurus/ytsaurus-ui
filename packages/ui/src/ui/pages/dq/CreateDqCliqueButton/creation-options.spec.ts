import {makeDqCreateParams} from './creation-options';

it('leaves credentials and deployment defaults to the controller', () => {
    const result = makeDqCreateParams({
        alias: 'sample',
        instance_count: 3,
        pool: 'batch',
        tree: ['default'],
        network_project: 'dq-network',
        runAfterCreation: true,
    });
    expect(result).toEqual({
        alias: 'sample',
        speclet_options: {
            pool: 'batch',
            pool_trees: ['default'],
            network_project: 'dq-network',
            instance_count: 3,
            active: true,
        },
    });
});

it('uses DQ resource names and does not activate a clique without a pool', () => {
    const result = makeDqCreateParams({
        alias: 'sample',
        pool: '',
        tree: ['default'],
        runAfterCreation: true,
        instance_count: 2,
        instance_cpu: {value: 6},
        instance_total_memory: {value: 8 * 1024 ** 3},
    });
    expect(result.speclet_options).toEqual({
        instance_count: 2,
        pool_trees: ['default'],
        cpu_limit: 6,
        memory_limit: 8 * 1024 ** 3,
        active: false,
    });
});
