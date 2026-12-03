import {test} from '../../../../playwright-components/core';

test('ClipboardButton: Default', async ({mount, expectScreenshot}) => {
    await mount('components/ClipboardButton/__tests__/ClipboardButton/Default');
    await expectScreenshot();
});
