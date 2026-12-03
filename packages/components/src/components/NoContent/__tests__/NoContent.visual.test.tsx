import {test} from '../../../../playwright-components/core';

test('NoContent: Default', async ({mount, expectScreenshot}) => {
    await mount('components/NoContent/__tests__/NoContent/Default');
    await expectScreenshot();
});

test('NoContent: PaddingLarge', async ({mount, expectScreenshot}) => {
    await mount('components/NoContent/__tests__/NoContent/PaddingLarge');
    await expectScreenshot();
});

test('NoContent: Vertical', async ({mount, expectScreenshot}) => {
    await mount('components/NoContent/__tests__/NoContent/Vertical');
    await expectScreenshot();
});
