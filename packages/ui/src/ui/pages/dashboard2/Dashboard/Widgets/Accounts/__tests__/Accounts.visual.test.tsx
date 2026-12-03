// @ts-expect-error
import yt from '@ytsaurus/javascript-wrapper/lib/yt';

import {test} from '../../../../../../playwright-components/core';

import {accountsHandler, accountsHandlerEmpty, accountsHandlerError} from './mocks';

test('Accounts: story <Default>', async ({mount, expectScreenshot, router}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(accountsHandler);

    await mount('pages/dashboard2/Dashboard/Widgets/Accounts/__tests__/Accounts/Default');
    await expectScreenshot();
});

test('Accounts: story <Default> with opened error', async ({
    mount,
    expectScreenshot,
    router,
    page,
}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(accountsHandler);

    await mount('pages/dashboard2/Dashboard/Widgets/Accounts/__tests__/Accounts/DefaultLarge');
    await page.getByTestId('item-error').click();

    await expectScreenshot();
});

test('Accounts: story <Empty>', async ({mount, expectScreenshot, router}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(accountsHandlerEmpty);

    await mount('pages/dashboard2/Dashboard/Widgets/Accounts/__tests__/Accounts/Empty');
    await expectScreenshot();
});

test('Accounts: story <Error>', async ({mount, expectScreenshot, router}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(accountsHandlerError);

    await mount('pages/dashboard2/Dashboard/Widgets/Accounts/__tests__/Accounts/Error');
    await expectScreenshot();
});
