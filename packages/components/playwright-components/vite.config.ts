import {createRequire} from 'node:module';
import {resolve} from 'node:path';

import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import commonjs from 'vite-plugin-commonjs';
import svgr from 'vite-plugin-svgr';

const configDir = __dirname;
const nodeModules = resolve(configDir, '../node_modules');

/** Same resolution as `.storybook/main.ts`: CJS `bignumber.js`, not `.mjs` (avoids `BigNumber.config is not a function` in CT). */
const require = createRequire(resolve(configDir, '../package.json'));
let bignumberBundleEntry: string;
try {
    bignumberBundleEntry = require.resolve('bignumber.js');
} catch {
    bignumberBundleEntry = resolve(nodeModules, 'bignumber.js/bignumber.js');
}

export default defineConfig({
    root: resolve(__dirname, 'playwright'),
    build: {outDir: resolve(__dirname, '.cache/gallery'), emptyOutDir: true},

    plugins: [
        svgr({
            include: /@gravity-ui\/icons\/.*\.svg(?:\?.*)?$/,
        }),
        commonjs(),
        react({
            babel: {
                presets: [
                    '@babel/preset-typescript',
                    ['@babel/preset-react', {runtime: 'automatic'}],
                ],
            },
        }),
    ],
    resolve: {
        alias: {
            'bignumber.js': bignumberBundleEntry,
            '@gravity-ui/uikit/styles/fonts': resolve(__dirname, 'playwright/no-fonts.scss'),
        },
    },
    optimizeDeps: {
        include: ['bignumber.js'],
    },
    css: {
        preprocessorOptions: {
            scss: {
                api: 'modern-compiler',
                loadPaths: [nodeModules],
            },
        },
    },
});
