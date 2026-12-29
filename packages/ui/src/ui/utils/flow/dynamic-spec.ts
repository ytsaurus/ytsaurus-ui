import isEqual_ from 'lodash/isEqual';

import unipika from '../../common/thor/unipika';
import ypath from '../../common/thor/ypath';
import {type UnipikaSettings} from '../../components/Yson/StructuredYson/StructuredYsonTypes';
import {prettyPrint} from '../unipika';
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

function decodeKey(key: string, wireKeys: boolean): string {
    return decodeDynamicSpecText(wireKeys ? unipika.unescapeKeyValue(key) : key);
}

export function decodeDynamicSpecValue(value: unknown, wireKeys = false): unknown {
    if (typeof value === 'string') {
        return decodeDynamicSpecText(value);
    }
    if (Array.isArray(value)) {
        return value.map((child) => decodeDynamicSpecValue(child, wireKeys));
    }
    if (value !== null && typeof value === 'object') {
        return Object.fromEntries(
            Object.entries(value).map(([key, child]) => [
                decodeKey(key, wireKeys),
                decodeDynamicSpecValue(child, wireKeys),
            ]),
        );
    }
    return value;
}

export function encodeDynamicSpecValue(
    value: unknown,
    original: unknown,
    wireKeys = false,
): unknown {
    if (isEqual_(value, decodeDynamicSpecValue(original, wireKeys))) {
        return original;
    }
    if (typeof value === 'string') {
        return unipika.utils.utf8.encode(value);
    }
    if (Array.isArray(value)) {
        return value.map((child, index) =>
            encodeDynamicSpecValue(
                child,
                Array.isArray(original) ? original[index] : undefined,
                wireKeys,
            ),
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
                    (rawKey) => decodeKey(rawKey, wireKeys) === key,
                );
                return [
                    originalKey ??
                        unipika.utils.utf8.encode(
                            wireKeys && key.startsWith('$') ? `$${key}` : key,
                        ),
                    encodeDynamicSpecValue(
                        child,
                        originalKey === undefined ? undefined : originalMap[originalKey],
                        wireKeys,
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
    return {path: dynamicSpecPath(path), value: value ?? null};
}

export function dynamicSpecPatchDiff(patch: FlowDynamicSpecPatch): Record<string, unknown> {
    const changes = patch.changes;
    const diff: Record<string, unknown> = Object.create(null);
    for (const {path, value} of changes) {
        const parts = dynamicSpecPathParts(path);
        let node = diff;
        for (const key of parts.slice(0, -1)) {
            node[key] = Object.assign(Object.create(null), mapValue(node[key]));
            node = node[key] as Record<string, unknown>;
        }
        if (parts.length) {
            node[parts[parts.length - 1]] = value;
        }
    }
    return diff;
}

// Keep the enclosing maps for context without formatting the entire base spec for every row.
export function dynamicSpecPatchFragment(base: unknown, patch: FlowDynamicSpecPatch) {
    type Change = FlowDynamicSpecPatch['changes'][number];
    type Branch = {children: Map<string, Branch>; change?: Change};
    const root: Branch = {children: new Map()};
    for (const change of patch.changes) {
        let branch = root;
        for (const key of dynamicSpecPathParts(change.path)) {
            let child = branch.children.get(key);
            if (!child) {
                child = {children: new Map()};
                branch.children.set(key, child);
            }
            branch = child;
        }
        branch.change = change;
    }

    function project(value: unknown, branch: Branch): {before: unknown; after: unknown} {
        if (branch.change) {
            return {before: value, after: branch.change.value};
        }
        const raw = ypath.getValue(value);
        const map = mapValue(raw);
        const before: Record<string, unknown> = Object.create(null);
        const after: Record<string, unknown> = Object.create(null);
        for (const [part, child] of branch.children) {
            // web_json doubles the leading dollar of literal map keys.
            const key = part.startsWith('$') ? '$' + part : part;
            const field = project(map && Object.hasOwn(map, key) ? map[key] : undefined, child);
            if (field.before !== undefined) before[key] = field.before;
            if (field.after !== undefined) after[key] = field.after;
        }
        const wrap = (fields: Record<string, unknown>) =>
            map && raw !== value ? {...(value as object), $value: fields} : fields;
        return {
            before: map ? wrap(before) : value,
            after: map || Object.keys(after).length ? wrap(after) : value,
        };
    }

    return project(base, root);
}

// Keep braces on separate lines and terminate every field so adding a key only adds lines.
export function formatDynamicSpecFragment(value: unknown, settings: UnipikaSettings): string {
    const format = {
        ...settings,
        asHTML: false,
        format: 'yson',
        indent: 2,
        compact: false,
        break: true,
        nonBreakingIndent: false,
        escapeWhitespace: true,
    };
    function render(node: unknown): string {
        const map = mapValue(node);
        if (!map || Object.hasOwn(map, '$value')) return prettyPrint(node, {...format});
        const fields = Object.keys(map)
            .sort()
            .map((key) => {
                const name = prettyPrint(unipika.unescapeKeyValue(key), {...format});
                return (name + ' = ' + render(map[key]) + ';').replace(/^/gm, '  ');
            });
        return ['{', ...fields, '}'].join('\n');
    }
    return render(value);
}

export function dynamicSpecPatchChangesFromDiff(
    patch: FlowDynamicSpecPatch,
    diff: unknown,
): Array<DynamicSpecEdit> {
    const originalPaths = new Set(
        patch.changes.map(({path}) => dynamicSpecPath(dynamicSpecPathParts(path))),
    );
    const changes: Array<DynamicSpecEdit> = [];
    const visit = (value: unknown, path: Array<string>) => {
        const map = mapValue(value);
        if (
            path.length &&
            (originalPaths.has(dynamicSpecPath(path)) || !map || !Object.keys(map).length)
        ) {
            changes.push({path, value});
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
                    [...path, unipika.unescapeKeyValue(key)],
                );
            }
        } else {
            edits.push({path, value: right});
        }
    };
    visit(before, after, []);
    return edits;
}
