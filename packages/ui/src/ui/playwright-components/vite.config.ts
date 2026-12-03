import {resolve} from 'path';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import commonjs from 'vite-plugin-commonjs';
import svgr from 'vite-plugin-svgr';

export default defineConfig({
    root: resolve(__dirname, 'playwright'),
    cacheDir: resolve(__dirname, process.env.IS_DOCKER ? '.cache-docker' : '.cache'),
    build: {outDir: resolve(__dirname, '.cache/gallery'), emptyOutDir: true},

    plugins: [
        svgr({
            include: '**/*.svg',
        }),
        commonjs(),
        react({
            babel: {
                presets: ['@babel/preset-typescript', '@babel/preset-react'],
            },
        }),
    ],
    resolve: {
        alias: [
            {
                // monaco-vim uses legacy paths that Monaco 0.56 no longer exports.
                find: 'monaco-editor/esm/vs',
                replacement: resolve(require.resolve('monaco-editor/editor/editor.api'), '../..'),
            },
            {find: /^~(.*)$/, replacement: '$1'},
        ],
    },
    css: {
        preprocessorOptions: {
            scss: {
                api: 'modern-compiler',
            },
        },
    },
});
