import {type StrawberryApi} from '../../../utils/strawberryControllerApi';
import {type DqCreationValues} from './CreateDqCliqueButton';

export function makeDqCreateParams(
    values: DqCreationValues,
): Extract<StrawberryApi, {action: 'create'}>['params'] {
    const cpuLimit = values.instance_cpu?.value;
    const memoryLimit = values.instance_total_memory?.value;
    const workerCapacity = values.worker_capacity?.value;

    return {
        alias: values.alias,
        speclet_options: {
            instance_count: values.instance_count,
            ...(cpuLimit === undefined ? {} : {cpu_limit: cpuLimit}),
            ...(memoryLimit === undefined ? {} : {memory_limit: memoryLimit}),
            ...(values.pool ? {pool: values.pool} : {}),
            pool_trees: values.tree,
            ...(workerCapacity === undefined ? {} : {backend: {worker_capacity: workerCapacity}}),
            active: values.runAfterCreation && Boolean(values.pool),
        },
    };
}
