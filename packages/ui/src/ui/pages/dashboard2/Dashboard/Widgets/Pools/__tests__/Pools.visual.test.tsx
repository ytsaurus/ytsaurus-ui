// @ts-expect-error
import yt from '@ytsaurus/javascript-wrapper/lib/yt';

import {test} from '../../../../../../playwright-components/core';

import {poolsHandler, poolsHandlerEmpty, poolsHandlerError} from './mocks';

test('Pools: story <Default>', async ({mount, expectScreenshot, router}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(poolsHandler);

    await mount('pages/dashboard2/Dashboard/Widgets/Pools/__tests__/Pools/Default');
    await expectScreenshot();
});

test('Pools: story <Default> with opened error', async ({
    mount,
    expectScreenshot,
    router,
    page,
}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(poolsHandler);

    await mount('pages/dashboard2/Dashboard/Widgets/Pools/__tests__/Pools/DefaultLarge');
    await page.getByTestId('item-error').click();

    await expectScreenshot();
});

test('Pools: story <Empty>', async ({mount, expectScreenshot, router}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(poolsHandlerEmpty);

    await mount('pages/dashboard2/Dashboard/Widgets/Pools/__tests__/Pools/Empty');
    await expectScreenshot();
});

test('Pools: story <Error>', async ({mount, expectScreenshot, router}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(poolsHandlerError);

    await mount('pages/dashboard2/Dashboard/Widgets/Pools/__tests__/Pools/Error');
    await expectScreenshot();
});
