import type * as React from 'react';

import {type RequestHandler} from 'msw';
import {
    type Locator,
    type Page,
    type PageScreenshotOptions,
    type PlaywrightTestArgs,
    type PlaywrightTestOptions,
    type PlaywrightWorkerArgs,
    type PlaywrightWorkerOptions,
    type TestFixture,
} from '@playwright/test';

export interface MountOptions {
    props?: Record<string, unknown>;
    width?: number | string;
    rootStyle?: React.CSSProperties;
}

interface ComponentFixtures {
    router: {use(...handlers: RequestHandler[]): Promise<void>};
}

type PlaywrightTestFixtures = PlaywrightTestArgs & PlaywrightTestOptions & ComponentFixtures;
type PlaywrightWorkerFixtures = PlaywrightWorkerArgs & PlaywrightWorkerOptions;
type PlaywrightFixtures = PlaywrightTestFixtures & PlaywrightWorkerFixtures;
export type PlaywrightFixture<T> = TestFixture<T, PlaywrightFixtures>;

export type Fixtures = {
    router: ComponentFixtures['router'];
    expectScreenshot: ExpectScreenshotFixture;
};

export interface ExpectScreenshotFixture {
    (props?: CaptureScreenshotParams): Promise<void>;
}

export interface CaptureScreenshotParams extends PageScreenshotOptions {
    nameSuffix?: string;
    component?: Locator | Page;
    themes?: Array<'light' | 'dark'>;
}
