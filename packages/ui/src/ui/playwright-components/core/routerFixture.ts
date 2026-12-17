import {type Route} from '@playwright/test';
import {type RequestHandler} from 'msw';
import {type Fixtures, type PlaywrightFixture} from './types';

export const routerFixture: PlaywrightFixture<Fixtures['router']> = async (
    {context, baseURL},
    use,
) => {
    let handlers: RequestHandler[] = [];
    let requestId = 0;
    const handle = async (route: Route) => {
        const original = route.request();
        if (original.isNavigationRequest()) {
            await route.fallback();
            return;
        }
        const request = new Request(original.url(), {
            method: original.method(),
            headers: await original.allHeaders(),
            body: original.postDataBuffer(),
        });
        for (const handler of handlers) {
            const result = await handler.run({
                request,
                requestId: String(++requestId),
                resolutionContext: {baseUrl: baseURL},
            });
            const response = result?.response;
            if (!response) {
                continue;
            }
            if (response.type === 'error') {
                await route.abort();
                return;
            }
            if (response.headers.get('x-msw-intention') === 'passthrough') {
                await route.fallback();
                return;
            }
            await route.fulfill({
                status: response.status,
                headers: Object.fromEntries(response.headers),
                body: Buffer.from(await response.arrayBuffer()),
            });
            return;
        }
        await route.fallback();
    };
    await context.route('**/*', handle);
    await use({
        async use(...nextHandlers) {
            handlers = [...nextHandlers, ...handlers];
        },
    });
    // Context teardown can cancel mocked responses that are still in flight.
    await context.unrouteAll({behavior: 'ignoreErrors'});
};
