import {
    type PoolCypressTree,
    type PoolCypressTreeOutput,
} from '../../store/reducers/scheduling/expanded-pools';
import find_ from 'lodash/find';
import indexOf_ from 'lodash/indexOf';
import isEmpty_ from 'lodash/isEmpty';
import map_ from 'lodash/map';
import reduce_ from 'lodash/reduce';

import ypath from '../../common/thor/ypath';
import {type EditJsonProps} from '../../components/EditJsonWithPreview/EditJsonWithPreview';
import {ROOT_POOL_NAME} from '../../constants/scheduling';
import {type OperationInfo, type PoolInfo} from '../../store/selectors/scheduling/scheduling-pools';
import {attachTreeLeaves, prepareTree} from '../../common/hammer/tree-list';
import {type ValueOf} from '../../types';
import {type PoolData, type PoolTreeNode} from './pool-child';

function getPool(pools: Array<PoolInfo>, name: string) {
    return find_(pools, (pool) => pool.name === name);
}

export function prepareTrees(trees: Array<unknown>) {
    return map_(trees, (tree) => ypath.getValue(tree, '')).sort();
}

export function prepareCurrentTree(defaultTree: unknown, trees: Array<string>, tree: string) {
    return tree !== '' && trees.indexOf(tree) !== -1
        ? tree
        : ypath.getValue(defaultTree, '') || trees[0];
}

export function preparePools(
    pools: Record<string, Partial<PoolInfo & {type: 'pool'}>>,
    operations: Record<string, Partial<OperationInfo>>,
) {
    const treeNodesMap = prepareTree<
        ValueOf<typeof pools>,
        ValueOf<typeof operations>,
        PoolData<'pool'>,
        PoolData<'operation'>
    >(pools, (entry: ValueOf<typeof pools>) => ypath.getValue(entry, '/parent') as string);

    attachTreeLeaves(treeNodesMap, operations, (operation: Partial<OperationInfo>) =>
        ypath.getValue(operation, '/pool'),
    );

    return map_(treeNodesMap);
}

export function computePathItems(pools: Array<PoolInfo>, name: string) {
    let pool: PoolInfo | undefined =
        getPool(pools, name) || ({parent: ROOT_POOL_NAME, name} as PoolInfo);
    const pathItems = [];

    // Unknown pool or dynamically created pool
    while (pool) {
        pathItems.unshift(pool.name);

        pool = getPool(pools, pool.parent);
    }

    return pathItems;
}

export function computePoolPath(pool: {name: string; parent?: string}, pools: Array<typeof pool>) {
    const partitions = [pool.name];
    let parent: string | undefined = pool.parent;

    while (parent && parent !== ROOT_POOL_NAME) {
        // eslint-disable-next-line @typescript-eslint/no-loop-func
        const parentPool = find_(pools, (item) => item.name === parent);
        partitions.unshift(parentPool?.name!);
        parent = parentPool?.parent;
    }

    return partitions.join('/');
}

/* eslint-disable prefer-const */
export function flattenAttributes(obj: PoolCypressTreeOutput | undefined) {
    const toReturn: Record<string, PoolCypressTreeOutput> = {};
    const object: PoolCypressTree | null | undefined = ypath.getValue(obj);

    for (let i in object) {
        if (!Object.hasOwnProperty.call(object, i)) {
            continue;
        }

        const innerObject: PoolCypressTree | null = ypath.getValue(object[i]);
        if (
            typeof innerObject === 'object' &&
            !Object.is(innerObject, null) &&
            Object.keys(innerObject!).length > 0
        ) {
            toReturn[i] = object[i];

            const flatObject = flattenAttributes(object[i]);
            for (let x in flatObject) {
                if (!Object.hasOwnProperty.call(flatObject, x)) {
                    continue;
                }

                toReturn[x] = flatObject[x];
            }
        } else {
            toReturn[i] = object[i];
        }
    }

    return toReturn;
}

function getResourceLimit(pool: PoolTreeNode | undefined, limitKey: string): number | '' {
    const value = Number(ypath.getValue(pool, `/cypressAttributes/resource_limits/${limitKey}`));
    return isNaN(value) ? '' : value;
}

function getPoolResourceLimit(pool: PoolTreeNode, path: string) {
    const value = Number(getPoolResourceValue(pool, path));

    return isNaN(value) ? undefined : value;
}

function prepareMinGuaranteed(pool?: PoolTreeNode, path = '') {
    const res = reduce_(
        pool?.children,
        (sum, item) => {
            const tmp = Number(getPoolResourceValue(item, path) || 0);
            return isNaN(tmp) ? sum : tmp + firstValidNumber(sum, 0)!;
        },
        NaN,
    );
    return isNaN(res) ? undefined : res;
}

function firstValidNumber(...args: number[]) {
    for (let i = 0; i < args.length; ++i) {
        if (!isNaN(args[i])) {
            return args[i];
        }
    }
    return undefined;
}

export const INTEGRAL_GUARANTEES_PREFIX = 'integral_guarantees/';

export const POOL_INTEGRAL_GUARANTEE_FIELD_TO_ATTR = {
    guaranteeType: INTEGRAL_GUARANTEES_PREFIX + 'guarantee_type',
    burstCpu: INTEGRAL_GUARANTEES_PREFIX + 'burst_guarantee_resources/cpu',
    burstRam: INTEGRAL_GUARANTEES_PREFIX + 'burst_guarantee_resources/memory',
    burstGpu: INTEGRAL_GUARANTEES_PREFIX + 'burst_guarantee_resources/gpu',
    flowCpu: INTEGRAL_GUARANTEES_PREFIX + 'resource_flow/cpu',
    flowRam: INTEGRAL_GUARANTEES_PREFIX + 'resource_flow/memory',
    flowGpu: INTEGRAL_GUARANTEES_PREFIX + 'resource_flow/gpu',
};

export const POOL_STRONG_RESOURCE_TYPE_TO_ATTRIBUTE = {
    cpuStrong: 'strong_guarantee_resources/cpu',
    gpuStrong: 'strong_guarantee_resources/gpu',
    memoryStrong: 'strong_guarantee_resources/memory',
    //userSlotsStrong: 'strong_guarantee_resources/user_slots',
};

export const POOL_GENERAL_TYPE_TO_ATTRIBUTE = {
    maxOperationCount: 'max_operation_count',
    maxRunningOperationCount: 'max_running_operation_count',
};

export const POOL_RESOURCE_TYPE_TO_ATTRIBUTE = {
    ...POOL_GENERAL_TYPE_TO_ATTRIBUTE,
    ...POOL_STRONG_RESOURCE_TYPE_TO_ATTRIBUTE,
    ...POOL_INTEGRAL_GUARANTEE_FIELD_TO_ATTR,
};

export interface PoolEditorFormValues {
    general: Partial<
        Record<PoolGeneralResourceType, InitialPoolResourceInfo> & {
            mode: 'fifo' | 'fair_share';
            weight: {value?: number; error?: string};
            name: string;
        }
    >; // TODO add description for another fields
    resourceGuarantee: Partial<Record<PoolStrongResourceType, InitialPoolResourceInfo>>;
    integralGuarantee: Partial<
        Record<Exclude<PoolIntegralResourceType, 'guaranteeType'>, InitialPoolResourceInfo> & {
            guaranteeType: 'none' | 'burst' | 'relaxed';
        }
    >;
    resourceLimits: {
        cpu: number | string;
        gpu: number | string;
        memory: number | string;
        userSlots: number | string;
    };
    otherSettings: {
        forbidImmediateOperations: boolean;
        fifoSortParams: Array<string>;
    };
    ephemeralSubpools: {
        createEphemeralSubpools: boolean;
        config: EditJsonProps['value'];
    };
}

export type PoolStrongResourceType = keyof typeof POOL_STRONG_RESOURCE_TYPE_TO_ATTRIBUTE;
export type PoolIntegralResourceType = keyof typeof POOL_INTEGRAL_GUARANTEE_FIELD_TO_ATTR;
export type PoolGeneralResourceType = keyof typeof POOL_GENERAL_TYPE_TO_ATTRIBUTE;
export type PoolResourceType = keyof typeof POOL_RESOURCE_TYPE_TO_ATTRIBUTE;

function getPoolResourceValue(pool: PoolTreeNode, path: string): number | undefined {
    // Listing the parent in Cypress may require read permissions the pool editor lacks.
    if (isEmpty_(pool.cypressAttributes)) {
        switch (path) {
            case POOL_STRONG_RESOURCE_TYPE_TO_ATTRIBUTE.gpuStrong:
                return pool.resources?.gpu?.min;
            case POOL_STRONG_RESOURCE_TYPE_TO_ATTRIBUTE.cpuStrong:
                return pool.resources?.cpu?.min;
            case POOL_STRONG_RESOURCE_TYPE_TO_ATTRIBUTE.memoryStrong:
                return pool.resources?.user_memory?.min;
        }
    }

    return ypath.getValue(pool.cypressAttributes, '/' + path);
}

export function getPoolResourceInfo(pool: PoolTreeNode, type: PoolResourceType) {
    const path = POOL_RESOURCE_TYPE_TO_ATTRIBUTE[type];

    // Orchid reports the full guarantee, including quota assigned to unloaded children.
    if (isEmpty_(pool.cypressAttributes) && pool.children.some((child) => child.incomplete)) {
        return {value: undefined, childrenSum: undefined};
    }

    return {
        value: getPoolResourceLimit(pool, path),
        childrenSum: prepareMinGuaranteed(pool, path),
    };
}

export interface InitialPoolResourceInfo {
    limit?: number;
    source?: string;
}

export function getPoolResourceInitialValue(
    pool: PoolTreeNode | undefined,
    type: PoolResourceType,
    allowSource: boolean,
): InitialPoolResourceInfo {
    if (!pool) {
        return {};
    }

    return {
        limit: getPoolResourceLimit(pool, POOL_RESOURCE_TYPE_TO_ATTRIBUTE[type]),
        source: allowSource ? pool.parent : undefined,
    };
}

export function getInitialValues(
    editItem: PoolTreeNode | undefined,
    allowedSources: Array<string>,
) {
    const slug = ypath.getValue(editItem, '/abc/slug');

    const allowSource = -1 !== indexOf_(allowedSources, editItem?.parent);

    return {
        general: {
            name: editItem?.name,
            abcService: slug
                ? {
                      key: slug,
                      value: slug,
                      title: ypath.getValue(editItem, '/abc/name'),
                  }
                : undefined,
            parent: editItem?.parent,
            mode: editItem?.mode,
            weight: ypath.getNumber(editItem, '/cypressAttributes/weight') as number | undefined,
            maxOperationCount: Object.assign(
                getPoolResourceInitialValue(editItem, 'maxOperationCount', allowSource),
                {source: undefined},
            ),
            maxRunningOperationCount: Object.assign(
                getPoolResourceInitialValue(editItem, 'maxRunningOperationCount', allowSource),
                {source: undefined},
            ),
        },
        resourceGuarantee: {
            cpuStrong: getPoolResourceInitialValue(editItem, 'cpuStrong', allowSource),
            gpuStrong: getPoolResourceInitialValue(editItem, 'gpuStrong', allowSource),
            memoryStrong: getPoolResourceInitialValue(editItem, 'memoryStrong', allowSource),
            //userSlotsStrong: getPoolResourceInitialValue(editItem, 'userSlotsStrong', allowSource),
        },
        integralGuarantee: {
            guaranteeType:
                ypath.getValue(
                    editItem,
                    `/cypressAttributes/${POOL_INTEGRAL_GUARANTEE_FIELD_TO_ATTR.guaranteeType}`,
                ) || 'none',
            burstCpu: getPoolResourceInitialValue(editItem, 'burstCpu', allowSource),
            burstRam: getPoolResourceInitialValue(editItem, 'burstRam', allowSource),
            burstGpu: getPoolResourceInitialValue(editItem, 'burstGpu', allowSource),
            flowCpu: getPoolResourceInitialValue(editItem, 'flowCpu', allowSource),
            flowRam: getPoolResourceInitialValue(editItem, 'flowRam', allowSource),
            flowGpu: getPoolResourceInitialValue(editItem, 'flowGpu', allowSource),
        },
        resourceLimits: {
            cpu: getResourceLimit(editItem, 'cpu'),
            gpu: getResourceLimit(editItem, 'gpu'),
            memory: getResourceLimit(editItem, 'memory'),
            userSlots: getResourceLimit(editItem, 'user_slots'),
        },
        otherSettings: {
            forbidImmediateOperations: ypath.getBoolean(editItem, '/forbidImmediateOperations'),
            fifoSortParams: ypath.getValue(editItem, '/fifoSortParams'),
        },
        ephemeralSubpools: {
            createEphemeralSubpools: ypath.getBoolean(editItem, '/createEphemeralSubpools'),
            config: {
                value: JSON.stringify(
                    ypath.getValue(editItem, '/cypressAttributes/ephemeral_subpool_config'),
                    null,
                    2,
                ),
            },
        },
    };
}
