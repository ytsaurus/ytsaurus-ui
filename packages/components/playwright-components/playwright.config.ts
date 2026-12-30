import {resolve} from 'node:path';
import {type PlaywrightTestConfig, defineConfig, devices} from '@playwright/test';

const pathFromSrc = (p: string) => resolve(__dirname, '../src', p);
const reporter: PlaywrightTestConfig['reporter'] = [
    ['list'],
    [
        'html',
        {
            open: 'never',
            outputFolder: resolve(__dirname, process.env.IS_DOCKER ? 'report-docker' : 'report'),
        },
    ],
];

const config: PlaywrightTestConfig = {
    tsconfig: '../tsconfig.json',
    outputDir: resolve(__dirname, 'test-results'),
    testDir: pathFromSrc('.'),
    testMatch: '*/**/__tests__/*.visual.test.tsx',
    updateSnapshots: process.env.UPDATE_REQUEST ? 'all' : 'missing',
    snapshotPathTemplate:
        '{testDir}/{testFileDir}/../__snapshots__/{testFileName}-snapshots/{arg}{-projectName}-linux{ext}',
    timeout: 10 * 1000,
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    retries: 3,
    workers: process.env.CI ? 8 : undefined,
    reporter,
    use: {
        testIdAttribute: 'data-qa',
        video: 'retain-on-failure',
        headless: true,
        screenshot: 'only-on-failure',
        timezoneId: 'UTC',
        baseURL: 'http://127.0.0.1:3101',
        serviceWorkers: 'block',
    },
    webServer: {
        cwd: resolve(__dirname, '..'),
        command:
            'vite build --config playwright-components/vite.config.ts && vite preview --config playwright-components/vite.config.ts --host 127.0.0.1 --port 3101 --strictPort',
        url: 'http://127.0.0.1:3101',
        timeout: 120_000,
    },
    // WebKit is omitted: unstable on many Linux setups (browser/context closes during CT).
    projects: [
        {
            name: 'chromium',
            use: {
                ...devices['Desktop Chrome'],
                deviceScaleFactor: 2,
            },
        },
    ],
};

export default defineConfig(config);
