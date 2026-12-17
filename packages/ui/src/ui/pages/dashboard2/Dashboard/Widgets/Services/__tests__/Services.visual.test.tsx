// @ts-expect-error
import yt from '@ytsaurus/javascript-wrapper/lib/yt';

import {test} from '../../../../../../playwright-components/core';

import {servicesHandler, servicesHandlerEmpty, servicesHandlerError} from './mocks';

test('Services: story <Default>', async ({mount, expectScreenshot, router}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(...servicesHandler);

    await mount('pages/dashboard2/Dashboard/Widgets/Services/__tests__/Services/Default');
    await expectScreenshot();
});

test('Services: story <Empty>', async ({mount, expectScreenshot, router}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(...servicesHandlerEmpty);

    await mount('pages/dashboard2/Dashboard/Widgets/Services/__tests__/Services/Empty');
    await expectScreenshot();
});

test('Services: story <Error>', async ({mount, expectScreenshot, router}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(...servicesHandlerError);

    await mount('pages/dashboard2/Dashboard/Widgets/Services/__tests__/Services/Error');
    await expectScreenshot();
});
