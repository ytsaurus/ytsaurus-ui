import {test} from '../../../playwright-components/core';

test('Label: AllThemesShowcase', async ({mount, expectScreenshot}) => {
    await mount('components/Label/__tests__/Label/AllThemesShowcase');
    await expectScreenshot();
});
