/* eslint-env node */
const {cpSync, existsSync, rmSync} = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const compiled = path.join(root, 'build/cjs');
const lib = path.join(root, 'lib');

rmSync(lib, {recursive: true, force: true});
cpSync(compiled, lib, {
    recursive: true,
    filter(file) {
        const relative = path.relative(compiled, file);
        if (relative.endsWith('.d.ts')) {
            // Keep legacy JS imports untyped until their module is migrated.
            return (
                existsSync(path.join(root, 'src', relative)) ||
                existsSync(path.join(root, 'src', relative.replace(/\.d\.ts$/, '.ts')))
            );
        }

        return true;
    },
});
