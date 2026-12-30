import {expect, test} from '../../../playwright-components/core';

test('YTErrorBlock: Default', async ({mount, expectScreenshot}) => {
    await mount('containers/Block/__tests__/Block/Default');
    await expectScreenshot();
});

test('YTErrorBlock: WithErrorObject', async ({mount, expectScreenshot}) => {
    await mount('containers/Block/__tests__/Block/WithErrorObject');
    await expectScreenshot();
});

test('YTErrorBlock: CompactView', async ({mount, expectScreenshot}) => {
    await mount('containers/Block/__tests__/Block/CompactView');
    await expectScreenshot();
});

test('YTErrorBlock: UnexpectedErrorFields', async ({mount, expectScreenshot, page}) => {
    await mount('containers/Block/__tests__/Block/UnexpectedErrorFields');
    await page.locator('.elements-error-details__error-toggler').click();
    await expectScreenshot();
});

test('YTErrorBlock: UnexpectedErrorFields2', async ({mount, expectScreenshot}) => {
    await mount('containers/Block/__tests__/Block/UnexpectedErrorFields2');
    await expectScreenshot();
});

test('YTErrorBlock: NoSpuriousDecodingError', async ({mount, page}) => {
    await mount('containers/Block/__tests__/Block/WithErrorObject');

    await expect(page.getByText('Internal server error', {exact: true})).toBeVisible();
    await expect(page.getByText('Nested error detail', {exact: true})).toBeVisible();
    await expect(page.getByText('Decoding error', {exact: true})).toHaveCount(0);
});
