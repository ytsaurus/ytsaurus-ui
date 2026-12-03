import {expect, test} from '../../../../playwright-components/core';

test('AccountDeleteEditor: prevents deletion when resources are in use', async ({
    mount,
    page,
    expectScreenshot,
}) => {
    await mount('pages/accounts/AccountEditorDialog/__tests__/AccountDeleteEditor/WithUsage');

    const deleteButton = page.getByRole('button', {name: 'Delete'});
    await deleteButton.click();

    await expect(page.getByText(/following resources are still used/)).toBeVisible();
    await expect(page.getByRole('button', {name: 'Yes'})).toHaveCount(0);
    await expect(deleteButton).toBeDisabled();
    await expectScreenshot();
});
