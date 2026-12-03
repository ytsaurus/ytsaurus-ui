import {expect, test} from '../../../../../../../playwright-components/core';

test('SchedulingPoolMetaTable: Customized', async ({mount, expectScreenshot, page}) => {
    await mount(
        'pages/scheduling/Content/tabs/Overview/SchedulingPoolMetaTable/__tests__/SchedulingPoolMetaTable/Customized',
    );

    await expect(page.getByText('General')).toBeVisible();
    await expect(page.getByText('Usage / Strong guarantees')).toBeVisible();
    await expect(page.getByText('Custom metadata')).toBeVisible();
    await expectScreenshot();
});
