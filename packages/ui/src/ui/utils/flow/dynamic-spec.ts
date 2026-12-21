import isEqual_ from 'lodash/isEqual';

import unipika from '../../common/thor/unipika';
import ypath from '../../common/thor/ypath';
import {
    type FlowDynamicSpecBlame,
    type FlowDynamicSpecPatch,
    type FlowDynamicSpecPatchChange,
    type FlowDynamicSpecSchema,
} from '../../../shared/yt-types';

export function dynamicSpecHasComment(comment?: string): boolean {
    return typeof comment === 'string' && !/^[\s\u0085]*$/u.test(comment);
}

export function decodeDynamicSpecText(value: string): string {
    if (Array.from(value).some((char) => char.charCodeAt(0) > 0xff)) {
        return value;
    }
    try {
        return unipika.utils.utf8.decode(value);
    } catch {
        return value;
    }
}

export function decodeDynamicSpecValue(value: unknown): unknown {
    if (typeof value === 'string') {
        return decodeDynamicSpecText(value);
    }
    if (Array.isArray(value)) {
        return value.map(decodeDynamicSpecValue);
    }
    if (value !== null && typeof value === 'object') {
        return Object.fromEntries(
            Object.entries(value).map(([key, child]) => [
                decodeDynamicSpecText(key),
                decodeDynamicSpecValue(child),
            ]),
        );
    }
    return value;
}

export function encodeDynamicSpecValue(value: unknown, original: unknown): unknown {
    if (isEqual_(value, decodeDynamicSpecValue(original))) {
        return original;
    }
    if (typeof value === 'string') {
        return unipika.utils.utf8.encode(value);
    }
    if (Array.isArray(value)) {
        return value.map((child, index) =>
            encodeDynamicSpecValue(child, Array.isArray(original) ? original[index] : undefined),
        );
    }
    if (value !== null && typeof value === 'object') {
        const originalMap =
            original !== null && typeof original === 'object' && !Array.isArray(original)
                ? (original as Record<string, unknown>)
                : {};
        return Object.fromEntries(
            Object.entries(value).map(([key, child]) => {
                const originalKey = Object.keys(originalMap).find(
                    (rawKey) => decodeDynamicSpecText(rawKey) === key,
                );
                return [
                    originalKey ?? unipika.utils.utf8.encode(key),
                    encodeDynamicSpecValue(
                        child,
                        originalKey === undefined ? undefined : originalMap[originalKey],
                    ),
                ];
            }),
        );
    }
    return value;
}

export function dynamicSpecPath(path: Array<string>): string {
    return path.length
        ? '/' + path.map((key) => ypath.YPath.escapeSpecialCharacters(key)).join('/')
        : '';
}

export function dynamicSpecPathParts(path: string): Array<string> {
    return ypath.YPath.parseRelative(path).map(({name}: {name: string}) =>
        ypath.YPath.fragmentToYSON(name),
    );
}

export function dynamicSpecSource(blame: FlowDynamicSpecBlame, path: Array<string>) {
    for (let depth = path.length; depth >= 0; --depth) {
        const key = dynamicSpecPath(path.slice(0, depth));
        if (Object.hasOwn(blame, key)) return blame[key];
    }
    return undefined;
}

export function dynamicSpecFieldAllowsRemoval(
    schema: FlowDynamicSpecSchema,
    path: string[],
): boolean {
    // The controller combines the base schema with the parameter types selected by the static spec.
    const expand = (nodes: FlowDynamicSpecSchema[]) => {
        const expanded = new Set(nodes);
        for (const node of expanded) {
            for (const branch of [...(node.allOf ?? []), ...(node.anyOf ?? [])])
                expanded.add(branch);
            if (node.$ref?.startsWith('#/definitions/')) {
                const key = node.$ref.slice('#/definitions/'.length);
                if (schema.definitions && Object.hasOwn(schema.definitions, key)) {
                    expanded.add(schema.definitions[key]);
                }
            }
        }
        return expanded;
    };

    let nodes = expand([schema]);
    for (const key of path) {
        const children: FlowDynamicSpecSchema[] = [];
        for (const node of nodes) {
            if (node.properties && Object.hasOwn(node.properties, key)) {
                children.push(node.properties[key]);
            } else if (node.additionalProperties) {
                children.push(node.additionalProperties);
            } else if (node.items && /^(0|[1-9]\d*)$/.test(key)) {
                const item = Array.isArray(node.items) ? node.items[Number(key)] : node.items;
                if (item) children.push(item);
            }
        }
        nodes = expand(children);
    }
    return [...nodes].some((node) => node['x-flow-removable'] === true);
}

export type DynamicSpecEdit = {path: Array<string>; value: unknown};

export function toDynamicSpecPatchChange({
    path,
    value,
}: DynamicSpecEdit): FlowDynamicSpecPatchChange {
    return value === undefined
        ? {path: dynamicSpecPath(path), remove: true}
        : {path: dynamicSpecPath(path), value};
}

export function dynamicSpecPatchDiff(patch: FlowDynamicSpecPatch): Record<string, unknown> {
    const changes = patch.changes;
    const diff: Record<string, unknown> = Object.create(null);
    for (const {path, value, remove} of changes) {
        const parts = dynamicSpecPathParts(path);
        let node = diff;
        for (const key of parts.slice(0, -1)) {
            node[key] = Object.assign(Object.create(null), mapValue(node[key]));
            node = node[key] as Record<string, unknown>;
        }
        if (parts.length) {
            node[parts[parts.length - 1]] = remove ? null : value;
        }
    }
    return diff;
}

export function dynamicSpecPatchChangesFromDiff(
    patch: FlowDynamicSpecPatch,
    diff: unknown,
): Array<DynamicSpecEdit> {
    const originalChanges = new Map(
        patch.changes.map((change) => [dynamicSpecPath(dynamicSpecPathParts(change.path)), change]),
    );
    const changes: Array<DynamicSpecEdit> = [];
    const visit = (value: unknown, path: Array<string>) => {
        const map = mapValue(value);
        const original = originalChanges.get(dynamicSpecPath(path));
        if (path.length && (original || !map || !Object.keys(map).length)) {
            changes.push({path, value: original?.remove && value === null ? undefined : value});
            return;
        }
        for (const [key, child] of Object.entries(map ?? {})) {
            visit(child, [...path, key]);
        }
    };
    if (mapValue(diff)) {
        visit(diff, []);
    }
    return changes;
}

function mapValue(value: unknown): Record<string, unknown> | undefined {
    return value !== null &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        !('$type' in value)
        ? (value as Record<string, unknown>)
        : undefined;
}

export function dynamicSpecEdits(before: unknown, after: unknown): Array<DynamicSpecEdit> {
    const edits: Array<DynamicSpecEdit> = [];
    const visit = (left: unknown, right: unknown, path: Array<string>) => {
        if (isEqual_(left, right)) return;
        const leftMap = mapValue(left);
        const rightMap = mapValue(right);
        if (leftMap && rightMap) {
            for (const key of new Set([...Object.keys(leftMap), ...Object.keys(rightMap)])) {
                visit(
                    Object.hasOwn(leftMap, key) ? leftMap[key] : undefined,
                    Object.hasOwn(rightMap, key) ? rightMap[key] : undefined,
                    [...path, key],
                );
            }
        } else {
            edits.push({path, value: right});
        }
    };
    visit(before, after, []);
    return edits;
}
