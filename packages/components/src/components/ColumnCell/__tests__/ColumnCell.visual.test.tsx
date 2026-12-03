import {test} from '../../../../playwright-components/core';

test('ColumnCell: Default', async ({mount, expectScreenshot}) => {
    await mount('components/ColumnCell/__tests__/ColumnCell/Default');
    await expectScreenshot();
});

test('ColumnCell: YqlInt64', async ({mount, expectScreenshot}) => {
    await mount('components/ColumnCell/__tests__/ColumnCell/YqlInt64');
    await expectScreenshot();
});

test('ColumnCell: YsonNumber', async ({mount, expectScreenshot}) => {
    await mount('components/ColumnCell/__tests__/ColumnCell/YsonNumber');
    await expectScreenshot();
});

test('ColumnCell: IncompleteYson', async ({mount, expectScreenshot, page}) => {
    await mount('components/ColumnCell/__tests__/ColumnCell/IncompleteYson');
    await expectScreenshot();
    await expectScreenshot({
        nameSuffix: 'Preview',
        beforeScreenshot: async () => {
            const cell = page.locator('.yt-column-cell');
            const box = await cell.boundingBox();

            if (!box) {
                throw new Error('ColumnCell is not visible');
            }

            await cell.hover({position: {x: box.width - 1, y: 1}});
        },
    });
    await expectScreenshot({
        nameSuffix: 'Tooltip',
        component: page,
        beforeScreenshot: async () => {
            await page.getByRole('button', {name: 'Click to load the complete value'}).hover();
            await page
                .getByText('Click to load the complete value', {exact: true})
                .waitFor({state: 'visible'});
        },
    });
});

test('ColumnCell: RawString', async ({mount, expectScreenshot}) => {
    await mount('components/ColumnCell/__tests__/ColumnCell/RawString');
    await expectScreenshot();
});
