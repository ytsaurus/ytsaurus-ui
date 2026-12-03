import type {ServiceConfig} from '@gravity-ui/app-builder';

import baseConfig from './build.app.config';

const port = Number(process.env.LOCAL_DEV_PORT ?? 8080);
if (!Number.isInteger(port) || port < 1 || port > 65534) {
    throw new Error('LOCAL_DEV_PORT must be an integer between 1 and 65534');
}

export default {
    ...baseConfig,
    client: {
        ...baseConfig.client,
        devServer: {
            port,
            host: '127.0.0.1',
            allowedHosts: ['127.0.0.1'],
        },
    },
    server: {
        ...baseConfig.server,
        port: port + 1,
        inspectBrk: undefined,
    },
} satisfies ServiceConfig;
