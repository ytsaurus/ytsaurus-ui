import {test as base} from '@playwright/test';

import {expectScreenshotFixture} from './expectScreenshotFixture';
import {routerFixture} from './routerFixture';
import {type Fixtures} from './types';

export const test = base.extend<Fixtures>({
    router: routerFixture,
    expectScreenshot: expectScreenshotFixture,
});

export {expect} from '@playwright/test';

export const smokeTest = (testSuffix: string, body: Parameters<typeof test>[2]) => {
    test.skip(({browserName}) => {
        return browserName !== 'chromium';
    }, 'Smoke test is only relevant in Chrome');

    test(`smoke ${testSuffix}`, {tag: ['@smoke']}, body);
};
