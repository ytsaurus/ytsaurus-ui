import {test} from '../../../playwright-components/core';

test('NoContent: Default', async ({mount, expectScreenshot}) => {
    await mount('components/NoContent/__tests__/NoContent/Default');
    await expectScreenshot();
});

test('NoContent: WithAction', async ({mount, expectScreenshot}) => {
    await mount('components/NoContent/__tests__/NoContent/WithAction');
    await expectScreenshot();
});

test('NoContent: WithComplexHint', async ({mount, expectScreenshot}) => {
    await mount('components/NoContent/__tests__/NoContent/WithComplexHint');
    await expectScreenshot();
});

test('NoContent: WithCustomSize', async ({mount, expectScreenshot}) => {
    await mount('components/NoContent/__tests__/NoContent/WithCustomSize');
    await expectScreenshot();
});

test('NoContent: WithLargePadding', async ({mount, expectScreenshot}) => {
    await mount('components/NoContent/__tests__/NoContent/WithLargePadding');
    await expectScreenshot();
});

test('NoContent: WithVerticalLayout', async ({mount, expectScreenshot}) => {
    await mount('components/NoContent/__tests__/NoContent/WithVerticalLayout');
    await expectScreenshot();
});
