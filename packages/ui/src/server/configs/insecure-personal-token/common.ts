import {statSync} from 'fs';

import {AuthPolicy} from '@gravity-ui/expresskit';
import {type AppConfig} from '@gravity-ui/nodekit';

import {addConfigurationError} from '../../components/configuration-errors';

const insecurePersonalAuthToken = process.env.YT_UI_INSECURE_PERSONAL_AUTH_TOKEN;
if (!insecurePersonalAuthToken) {
    throw new Error('Set YT_UI_INSECURE_PERSONAL_AUTH_TOKEN to a non-empty token');
}

const config = {
    insecurePersonalAuthToken,
    adjustAppConfig(nodekit) {
        // Provide a fallback token for background YT requests; robot tokens from the secret file take precedence.
        process.env.YT_TOKEN = insecurePersonalAuthToken;

        const {ytInterfaceSecret} = nodekit.config;
        if (ytInterfaceSecret && !statSync(ytInterfaceSecret, {throwIfNoEntry: false})) {
            Object.assign(nodekit.config, {ytInterfaceSecret: undefined});
        }

        const port = Number(process.env.APP_PORT ?? 8081);
        // ExpressKit prioritizes APP_PORT over config.appPort.
        delete process.env.APP_PORT;

        Object.assign(nodekit.config, {
            appAuthPolicy: AuthPolicy.disabled,
            // ExpressKit forwards appPort to listen(), which also accepts an options object.
            appPort: {port, host: '127.0.0.1'},
            ytApiUseCORS: false,
            ytApiDisableHeavyProxies: true,
            allowPasswordAuth: false,
            ytOAuthSettings: undefined,
        });
        nodekit.config.appBeforeAuthMiddleware = [
            ...(nodekit.config.appBeforeAuthMiddleware ?? []),
            (req, _res, next) => {
                req.yt = {ytApiAuthHeaders: {Authorization: `OAuth ${insecurePersonalAuthToken}`}};
                next();
            },
        ];
        Object.assign(nodekit.config.uiSettings, {
            aiChatConfig: undefined,
            directDownload: false,
        });
        addConfigurationError({
            message:
                'Personal token mode: authentication is disabled. Anyone with access to this UI can perform actions with the permissions of your personal YT token. Do not expose this UI to other users.',
        });
    },
} satisfies Partial<AppConfig>;

export default config;
