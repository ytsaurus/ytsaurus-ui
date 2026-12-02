import path from 'path';
import {
    createLayoutPlugin,
    createRenderFunction,
    createYandexMetrikaPlugin,
} from '@gravity-ui/app-layout';
import {type ConfigData} from '../shared/yt-types';

const manifestPath = path.resolve(__dirname, '../../dist/public/build/assets-manifest.json');

const renderLayout = createRenderFunction([
    createLayoutPlugin({manifest: manifestPath}),
    createYandexMetrikaPlugin(),
]);

export type AppLayoutConfig = Parameters<typeof renderLayout<ConfigData>>[0] & {
    data: ConfigData;
};

export default renderLayout;
