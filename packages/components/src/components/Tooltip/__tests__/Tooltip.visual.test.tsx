import {test} from '../../../../playwright-components/core';

test('Tooltip: Default', async ({mount, expectScreenshot, page}) => {
    await mount('components/Tooltip/__tests__/Tooltip/Default');

    await expectScreenshot({
        component: page,
        beforeScreenshot: async () => {
            await page.getByText('Hover me').hover();
            await page.getByText('Simple text', {exact: true}).waitFor({state: 'visible'});
        },
    });
});
