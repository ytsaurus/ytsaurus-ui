import type {StorybookConfig} from '@storybook/react-webpack5';
import path from 'path';

const config: StorybookConfig = {
    framework: '@storybook/react-webpack5',
    stories: ['../src/**/*.stories.@(ts|tsx)'],
    staticDirs: ['../public'],
    addons: [
        {
            name: '@storybook/addon-styling-webpack',
            options: {
                rules: [
                    {
                        test: /\.(css|scss)$/i,
                        use: ['style-loader', 'css-loader', 'sass-loader'],
                    },
                ],
            },
        },
        './theme-addon/register.tsx',
        'msw-storybook-addon',
        '@storybook/addon-webpack5-compiler-babel',
    ],
    typescript: {
        check: false, // `false` is default value, but `checked` field is required in types.
        reactDocgen: 'react-docgen-typescript',
    },
    webpackFinal: async (config) => {
        const {configureWebpackConfigForStorybook} = await import(
            /* webpackChunkName: "app-builder" */ '@gravity-ui/app-builder'
        );
        const uiCoreConfig = await configureWebpackConfigForStorybook(
            'production',
            {
                includes: [path.resolve(__dirname, '../src')],
                monaco: {languages: ['markdown', 'json']},
                fallback: {
                    path: require.resolve('path-browserify'),
                },
            },
            [
                {
                    test: /\.otf$/,
                    issuer: /\.s?css$/,
                    type: 'asset/resource',
                    generator: {
                        filename: 'assets/fonts/[name].[contenthash:8][ext]',
                        publicPath: '../',
                    },
                },
            ],
        );

        config.plugins!.unshift(...uiCoreConfig.plugins);
        config.resolve = {
            ...config.resolve,
            ...uiCoreConfig.resolve,
            alias: {
                ...config.resolve!.alias,
                ...uiCoreConfig.resolve.alias,
                // monaco-vim uses legacy paths that Monaco 0.56 no longer exports.
                'monaco-editor/esm/vs': path.resolve(
                    require.resolve('monaco-editor/editor/editor.api'),
                    '../..',
                ),
            },
            modules: [...config.resolve!.modules!, ...uiCoreConfig.resolve.modules],
            extensions: [...config.resolve!.extensions!, ...uiCoreConfig.resolve.extensions],
        };
        config.module = {
            ...config.module,
            rules: uiCoreConfig.module.rules,
        };
        config.devtool = 'source-map';

        return config;
    },
};

export default config;
