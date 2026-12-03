import {resolve} from 'path';

import {type PlaywrightTestConfig} from '@playwright/test';
import {defineConfig, devices} from '@playwright/test';

function pathFromRoot(p: string) {
    return resolve(__dirname, '../../../', p);
}

const reporter: PlaywrightTestConfig['reporter'] = [];

reporter.push(
    ['list'],
    [
        'html',
        {
            open: 'never',
            outputFolder: resolve(__dirname, process.env.IS_DOCKER ? 'report-docker' : 'report'),
        },
    ],
);

/**
 * See https://playwright.dev/docs/test-configuration.
 */
const config: PlaywrightTestConfig = {
    outputDir: resolve(__dirname, 'test-results'),
    testDir: pathFromRoot('src'),
    testMatch: ['*/**/__tests__/*.visual.test.tsx', '*/**/__tests__/*.component.test.tsx'],
    updateSnapshots: process.env.UPDATE_REQUEST ? 'all' : 'missing',
    snapshotPathTemplate:
        '{testDir}/{testFileDir}/../__snapshots__/{testFileName}-snapshots/{arg}{-projectName}-linux{ext}',
    /* Maximum time one test can run for. */
    timeout: 10 * 1000,
    /* Run tests in files in parallel */
    fullyParallel: true,
    /* Fail the build on CI if you accidentally left test.only in the source code. */
    forbidOnly: Boolean(process.env.CI),
    /* 
        Retry everytime to avoid unccesary flaps
        TODO: try to fix flaps in CI
    */
    retries: process.env.CI ? 3 : 0,
    /* Opt out of parallel tests on CI. */
    workers: process.env.CI ? 4 : 8,
    /* Reporter to use. See https://playwright.dev/docs/test-reporters */
    reporter,
    /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
    use: {
        testIdAttribute: 'data-qa',
        video: 'retain-on-failure',
        headless: true,
        screenshot: 'only-on-failure',
        timezoneId: 'UTC',
        baseURL: 'http://127.0.0.1:3100',
        serviceWorkers: 'block',
    },
    webServer: {
        cwd: pathFromRoot('.'),
        command:
            'vite build --config src/ui/playwright-components/vite.config.ts && vite preview --config src/ui/playwright-components/vite.config.ts --host 127.0.0.1 --port 3100 --strictPort',
        url: 'http://127.0.0.1:3100',
        timeout: 300_000,
    },
    /* Configure projects for major browsers */
    projects: [
        {
            name: 'chromium',
            use: {
                ...devices['Desktop Chrome'],
                deviceScaleFactor: 2,
            },
        },
        {
            name: 'webkit',
            workers: 2,
            use: {
                ...devices['Desktop Safari'],
                deviceScaleFactor: 2,
            },
        },
    ],
};

export default defineConfig(config);
