import {test} from '../../../playwright-components/core';

test('FormatNumber: Number', async ({page, mount, expectScreenshot}) => {
    const mounted = await mount('components/FormatNumber/__tests__/FormatNumber/Number', {
        width: 300,
    });
    await mounted.locator('.yt-format-number').hover();
    await page.locator('.yt-tooltip__popup').waitFor({state: 'visible'});
    await expectScreenshot();
});

test('FormatNumber: NumberWithTooltip', async ({page, mount, expectScreenshot}) => {
    const mounted = await mount(
        'components/FormatNumber/__tests__/FormatNumber/NumberWithTooltip',
        {width: 300},
    );
    await mounted.locator('.yt-format-number').hover();
    await page.locator('.yt-tooltip__popup').waitFor({state: 'visible'});
    await expectScreenshot();
});

test('FormatNumber: NumberWithoutTooltip', async ({page, mount, expectScreenshot}) => {
    const mounted = await mount(
        'components/FormatNumber/__tests__/FormatNumber/NumberWithoutTooltip',
        {width: 300},
    );
    await mounted.locator('.yt-format-number').hover();
    await page.locator('.yt-tooltip__popup').waitFor({state: 'visible'});
    await expectScreenshot();
});

test('FormatNumber: NumberSmart', async ({page, mount, expectScreenshot}) => {
    const mounted = await mount('components/FormatNumber/__tests__/FormatNumber/NumberSmart', {
        width: 300,
    });
    await mounted.locator('.yt-format-number').hover();
    await page.locator('.yt-tooltip__popup').waitFor({state: 'visible'});
    await expectScreenshot();
});

test('FormatNumber: Bytes', async ({page, mount, expectScreenshot}) => {
    const mounted = await mount('components/FormatNumber/__tests__/FormatNumber/Bytes', {
        width: 300,
    });
    await mounted.locator('.yt-format-number').hover();
    await page.locator('.yt-tooltip__popup').waitFor({state: 'visible'});
    await expectScreenshot();
});

test('FormatNumber: Bytes100Kb', async ({page, mount, expectScreenshot}) => {
    const mounted = await mount('components/FormatNumber/__tests__/FormatNumber/Bytes100Kb', {
        width: 300,
    });
    await mounted.locator('.yt-format-number').hover();
    await page.locator('.yt-tooltip__popup').waitFor({state: 'visible'});
    await expectScreenshot();
});
