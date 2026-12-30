import {test} from '../../../playwright-components/core';

test('CountsList: Default', async ({mount, expectScreenshot}) => {
    await mount('components/CountsList/__tests__/CountsList/Default');
    await expectScreenshot();
});

test('CountsList: WithHiddenAll', async ({mount, expectScreenshot}) => {
    await mount('components/CountsList/__tests__/CountsList/WithHiddenAll');
    await expectScreenshot();
});

test('CountsList: WithSelectedItems', async ({mount, expectScreenshot}) => {
    await mount('components/CountsList/__tests__/CountsList/WithSelectedItems');
    await expectScreenshot();
});

test('CountsList: WithSelectedItemsAndActions', async ({mount, expectScreenshot}) => {
    await mount('components/CountsList/__tests__/CountsList/WithSelectedItemsAndActions');
    await expectScreenshot();
});

test('CountsList: LargeDataset', async ({mount, expectScreenshot}) => {
    await mount('components/CountsList/__tests__/CountsList/LargeList');
    await expectScreenshot();
});

test('CountsList: EmptyList', async ({mount, expectScreenshot}) => {
    await mount('components/CountsList/__tests__/CountsList/EmptyList');
    await expectScreenshot();
});

test('CountsList: SingleItem', async ({mount, expectScreenshot}) => {
    await mount('components/CountsList/__tests__/CountsList/SingleItem');
    await expectScreenshot();
});
