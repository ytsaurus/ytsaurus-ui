import React from 'react';

import {expect, test} from '../../../../../../playwright-components/core';

import {TargetQueueStories} from '../__stories__';

test('TargetQueue: switches a named consumer', async ({mount, expectScreenshot, page}) => {
    await mount(<TargetQueueStories.NamedConsumers />);

    await page.getByText('primary', {exact: true}).click();
    await page.getByText('analytics', {exact: true}).click();
    await expect(
        page.getByText('test-cluster://home/queues/analytics', {exact: true}),
    ).toBeVisible();
    await page.mouse.move(0, 0);
    await expectScreenshot();
});

test('TargetQueue: shows an error and switches to a healthy consumer', async ({
    mount,
    expectScreenshot,
    page,
}) => {
    // WebKit retains fallback-font grid widths when Inter loads after mount.
    await page.evaluate(() => document.fonts.load('14px Inter'));
    await mount(<TargetQueueStories.BrokenNamedConsumer />);

    const errorCounter = page.getByText('Errors (1)', {exact: true});
    const errorDialog = page.getByRole('dialog');

    await test.step('Show the selected consumer diagnostics', async () => {
        await expect(errorCounter).toBeVisible();
        await expectScreenshot();
    });

    await test.step('Open and close the consumer error details', async () => {
        await errorCounter.click();

        await expect(errorDialog.getByText('Consumer failed', {exact: true})).toBeVisible();
        await errorDialog.press('Escape');
        await expect(errorDialog).not.toBeVisible();
    });

    await test.step('Switch to a healthy consumer and clear the error', async () => {
        await page.getByText('broken', {exact: true}).click();
        await page.getByText('primary', {exact: true}).click();
        await expect(
            page.getByText('test-cluster://home/queues/primary', {exact: true}),
        ).toBeVisible();
        await expect(errorCounter).not.toBeVisible();
        await page.mouse.move(0, 0);
        await expectScreenshot();
    });
});
