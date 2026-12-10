import {makeDqCreateParams} from './utils';

describe('makeDqCreateParams', () => {
    it.each([undefined, {value: undefined}])(
        'leaves credentials and deployment defaults to the controller when worker capacity is %p',
        (worker_capacity) => {
            const result = makeDqCreateParams({
                alias: 'sample',
                instance_count: 3,
                pool: 'batch',
                tree: ['default'],
                worker_capacity,
                runAfterCreation: true,
            });
            expect(result).toEqual({
                alias: 'sample',
                speclet_options: {
                    pool: 'batch',
                    pool_trees: ['default'],
                    instance_count: 3,
                    active: true,
                },
            });
        },
    );

    it('uses DQ resource names and keeps cliques without a pool stopped', () => {
        const values = {
            alias: 'sample',
            pool: '',
            tree: ['default'],
            runAfterCreation: false,
            instance_count: 2,
            worker_capacity: {value: 17},
            instance_cpu: {value: 6},
            instance_total_memory: {value: 8 * 1024 ** 3},
        };
        const result = makeDqCreateParams(values);
        expect(result.speclet_options).toEqual({
            instance_count: 2,
            pool_trees: ['default'],
            backend: {worker_capacity: 17},
            cpu_limit: 6,
            memory_limit: 8 * 1024 ** 3,
            active: false,
        });
        expect(makeDqCreateParams({...values, runAfterCreation: true}).speclet_options.active).toBe(
            false,
        );
    });
});
