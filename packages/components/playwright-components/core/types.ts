import type {
    Locator,
    Page,
    PageScreenshotOptions,
    PlaywrightTestArgs,
    PlaywrightTestOptions,
    PlaywrightWorkerArgs,
    PlaywrightWorkerOptions,
    TestFixture,
} from '@playwright/test';

type PlaywrightTestFixtures = PlaywrightTestArgs & PlaywrightTestOptions;
type PlaywrightWorkerFixtures = PlaywrightWorkerArgs & PlaywrightWorkerOptions;
type PlaywrightFixtures = PlaywrightTestFixtures & PlaywrightWorkerFixtures;
export type PlaywrightFixture<T> = TestFixture<T, PlaywrightFixtures>;

export type Fixtures = {
    expectScreenshot: ExpectScreenshotFixture;
};

export interface ExpectScreenshotFixture {
    (props?: CaptureScreenshotParams): Promise<void>;
}

export interface CaptureScreenshotParams extends PageScreenshotOptions {
    nameSuffix?: string;
    component?: Locator | Page;
    themes?: Array<'light' | 'dark'>;
    /** Run before each themed screenshot (e.g. hover to open a portaled tooltip). */
    beforeScreenshot?: () => Promise<void>;
}
