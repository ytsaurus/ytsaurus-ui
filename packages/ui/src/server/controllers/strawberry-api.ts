import axios from 'axios';

import {type Request, type Response} from 'express';
import {UNEXPECTED_PIPE_AXIOS_RESPONSE, pipeAxiosResponse, sendAndLogError} from '../utils';
import {getUserYTApiSetup} from '../components/requestsSetup';
import {getPreloadedClusterUiConfig} from '../components/cluster-params';
import {getClustersFromConfig} from '../components/utils';
import {YT_LOCAL_CLUSTER_ID} from '../constants';

export async function strawberryProxyApi(req: Request, res: Response) {
    try {
        await strawberryProxyApiImpl(req, res);
    } catch (e: any) {
        const error = axios.isAxiosError(e) ? new Error(e.message) : e;
        await sendAndLogError(req.ctx, res, 502, error, {
            method: 'nodejs',
            query: req.query,
            page: req.headers.referer,
        });
    }
}

const getBaseUrlConfigParameter = (engine: string) => {
    const CLUSTER_CONFIG_ENGINE_URL_MAP = {
        chyt: 'chyt_controller_base_url',
        dq: 'dq_controller_base_url',
        spyt: 'livy_controller_base_url',
    } as const;

    if (!(engine in CLUSTER_CONFIG_ENGINE_URL_MAP)) return null;
    return CLUSTER_CONFIG_ENGINE_URL_MAP[engine as keyof typeof CLUSTER_CONFIG_ENGINE_URL_MAP];
};

async function strawberryProxyApiImpl(req: Request, res: Response) {
    const {action, engine, ytAuthCluster: cluster} = req.params;
    const ALLOWED_ACTIONS = new Set([
        'describe',
        'list',
        'create',
        'remove',
        'start',
        'stop',
        'get_brief_info',
        'describe_options',
        'describe_default_options',
        'edit_options',
        'get_speclet',
    ]);

    const baseUrlConfigParameter = getBaseUrlConfigParameter(engine);

    if (!baseUrlConfigParameter) {
        return sendAndLogError(req.ctx, res, 400, new Error('api engine is not supported'));
    }

    if (!ALLOWED_ACTIONS.has(action)) {
        return sendAndLogError(
            req.ctx,
            res,
            400,
            new Error(`${engine.toUpperCase()} action - '${action}', is not supported`),
        );
    }

    const isDeveloper = req.query.isDeveloper === 'true';
    const config = await getPreloadedClusterUiConfig(cluster, req.ctx, isDeveloper);
    const baseUrl = config[baseUrlConfigParameter];

    if (!baseUrl) {
        return sendAndLogError(
            req.ctx,
            res,
            500,
            new Error(`//sys/@ui_config/${baseUrlConfigParameter} is not defined`),
        );
    }
    const {ctx} = req;

    const {authHeaders, isLocalCluster, setup} = getUserYTApiSetup(cluster, req);
    const headers = {
        ...ctx.getMetadata(),
        'accept-encoding': 'gzip',
        ...authHeaders,
        ...(engine === 'dq' && config.dq_controller_host
            ? {host: config.dq_controller_host}
            : undefined),
        ...(isLocalCluster && setup.authentication === 'none'
            ? {'X-YT-TestUser': 'root'}
            : undefined),
        accept: 'application/json',
    };

    // The local UI alias is not a cluster name registered in Strawberry.
    // Use the public proxy, before PROXY_INTERNAL rewrites it for UI-to-YT requests.
    const controllerCluster =
        isLocalCluster && cluster === YT_LOCAL_CLUSTER_ID
            ? getClustersFromConfig()[cluster].proxy
            : cluster;

    const request =
        action === 'describe'
            ? {url: `${baseUrl}/describe`, method: 'GET', data: undefined}
            : {url: `${baseUrl}/${controllerCluster}/${action}`, method: 'POST', data: req.body};

    return axios
        .request({
            ...request,
            headers,
            timeout: 100000,
            responseType: 'stream',
            validateStatus: () => true,
        })
        .then(async (response) => {
            const pipedSize = await pipeAxiosResponse(ctx, res, response);
            if (!pipedSize) {
                throw new Error(UNEXPECTED_PIPE_AXIOS_RESPONSE);
            }
        });
}
