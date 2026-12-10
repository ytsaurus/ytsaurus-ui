type Resources = {
    instance_count?: number;
    cpu_limit?: number;
    memory_limit?: number;
    total_cpu?: number;
    total_memory?: number;
};

export function withTotalResources<T extends Resources>(value: T) {
    const {cpu_limit, memory_limit, ...attributes} = value;
    const {instance_count} = attributes;
    return {
        ...attributes,
        total_cpu:
            value.total_cpu ??
            (instance_count !== undefined && cpu_limit !== undefined
                ? instance_count * cpu_limit
                : undefined),
        total_memory:
            value.total_memory ??
            (instance_count !== undefined && memory_limit !== undefined
                ? instance_count * memory_limit
                : undefined),
    };
}
