import {type DqCreationValues} from './CreateDqCliqueButton';

export function makeDqCreateParams(values: DqCreationValues) {
    return {
        alias: values.alias,
        speclet_options: {
            instance_count: values.instance_count,
            ...(values.instance_cpu?.value === undefined
                ? {}
                : {cpu_limit: values.instance_cpu.value}),
            ...(values.instance_total_memory?.value === undefined
                ? {}
                : {memory_limit: values.instance_total_memory.value}),
            ...(values.pool ? {pool: values.pool} : {}),
            pool_trees: values.tree,
            ...(values.network_project ? {network_project: values.network_project} : {}),
            active: values.runAfterCreation && Boolean(values.pool),
        },
    };
}
