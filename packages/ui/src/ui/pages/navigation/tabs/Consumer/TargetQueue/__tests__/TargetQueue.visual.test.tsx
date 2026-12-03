import {expect, test} from '../../../../../../playwright-components/core';

test('TargetQueue: switches a named consumer', async ({mount, expectScreenshot, page}) => {
    await mount('pages/navigation/tabs/Consumer/TargetQueue/__tests__/TargetQueue/NamedConsumers');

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
    await mount(
        'pages/navigation/tabs/Consumer/TargetQueue/__tests__/TargetQueue/BrokenNamedConsumer',
    );

    await test.step('Show the selected consumer error', async () => {
        await expect(page.getByText('Consumer failed', {exact: true})).toBeVisible();
        await expectScreenshot();
    });

    await test.step('Switch to a healthy consumer and clear the error', async () => {
        await page.getByText('broken', {exact: true}).click();
        await page.getByText('primary', {exact: true}).click();
        await expect(
            page.getByText('test-cluster://home/queues/primary', {exact: true}),
        ).toBeVisible();
        await expect(page.getByText('Consumer failed', {exact: true})).not.toBeVisible();
        await page.mouse.move(0, 0);
        await expectScreenshot();
    });
});
