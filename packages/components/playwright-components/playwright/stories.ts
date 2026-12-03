/// <reference types="vite/client" />
import type {ElementType} from 'react';

const modules = import.meta.glob<Record<string, ElementType>>(
    '../../src/**/__tests__/*.playwright-stories.{ts,tsx}',
);
const stories = new Map<string, () => Promise<Record<string, ElementType>>>();

for (const [file, load] of Object.entries(modules)) {
    const path = file.slice('../../src/'.length).replace(/\.playwright-stories\.tsx?$/, '');
    if (stories.has(path)) {
        throw new Error(`Duplicate Playwright stories path: ${path}`);
    }
    stories.set(path, load);
}

export async function loadStory(id: string): Promise<ElementType> {
    const separator = id.lastIndexOf('/');
    const path = id.slice(0, separator);
    const name = id.slice(separator + 1);
    const load = stories.get(path);
    if (!load) {
        throw new Error(`Unknown Playwright stories file: ${path} (story: ${id})`);
    }
    const module = await load();
    if (!Object.hasOwn(module, name)) {
        throw new Error(`Unknown Playwright story export: ${name} (file: ${path})`);
    }
    return module[name];
}
