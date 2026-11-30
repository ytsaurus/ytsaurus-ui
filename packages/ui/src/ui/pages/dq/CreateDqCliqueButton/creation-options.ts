import i18n from './i18n';

export function isOptionsMap(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function validateDqOptions(value: unknown): Record<string, unknown> {
    if (!isOptionsMap(value)) {
        throw new Error(i18n('error_yson-map'));
    }
    function check(item: unknown) {
        if (Array.isArray(item)) {
            item.forEach(check);
        } else if (isOptionsMap(item)) {
            for (const [key, nested] of Object.entries(item)) {
                if (
                    [
                        'token',
                        'tokenfile',
                        'vaultenv',
                        'yttoken',
                        'yttokenfile',
                        'vaultfiles',
                        'securevault',
                        'secrets',
                    ].includes(key.replace(/_/g, '').toLowerCase())
                ) {
                    throw new Error(i18n('error_credentials'));
                }
                check(nested);
            }
        }
    }
    check(value);
    return value;
}

export function mergeDqOptions(
    defaults: Record<string, unknown>,
    options: Record<string, unknown>,
): Record<string, unknown> {
    const result = {...defaults};
    for (const [key, value] of Object.entries(options)) {
        Object.defineProperty(result, key, {
            enumerable: true,
            configurable: true,
            writable: true,
            value:
                isOptionsMap(value) && isOptionsMap(defaults[key])
                    ? mergeDqOptions(defaults[key], value)
                    : value,
        });
    }
    return result;
}

export function makeDqCreateParams({
    alias,
    options,
    user,
    token,
    pool,
    poolTrees,
    start,
    count,
    cpu,
    memory,
}: {
    alias: string;
    options: Record<string, unknown>;
    user: string;
    token: string;
    pool?: string;
    poolTrees: string[];
    start: boolean;
    count: number;
    cpu?: number;
    memory?: number;
}) {
    const config = validateDqOptions(options);
    if (config.coordinator !== undefined && !isOptionsMap(config.coordinator)) {
        throw new Error(i18n('error_coordinator-map'));
    }
    return {
        alias,
        speclet_options: {
            ...config,
            coordinator: {...(isOptionsMap(config.coordinator) ? config.coordinator : {}), user},
            instance_count: count,
            ...(cpu === undefined ? {} : {cpu_limit: cpu}),
            ...(memory === undefined ? {} : {memory_limit: memory}),
            pool: pool || undefined,
            pool_trees: poolTrees,
            active: start && Boolean(pool),
        },
        secrets: {YT_TOKEN: token},
    };
}
