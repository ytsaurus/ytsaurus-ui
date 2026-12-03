// @ts-expect-error
import yt from '@ytsaurus/javascript-wrapper/lib/yt';

import {test} from '../../../../../../playwright-components/core';

import {
    operationEventsHandler,
    operationEventsHandlerEmpty,
    operationEventsHandlerError,
} from '../__stories__/mocks';

test('Incarnations: Default', async ({mount, expectScreenshot, page, router}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(operationEventsHandler);
    await mount('pages/operations/OperationDetail/tabs/incarnations/__tests__/Incarnation/Default');
    await page.getByText('1b300024-abd4f4c4-d9ff576a-9989d2c0').click();
    await expectScreenshot();
});

test('Incarnations: Error', async ({mount, expectScreenshot, router}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(operationEventsHandlerError);
    await mount('pages/operations/OperationDetail/tabs/incarnations/__tests__/Incarnation/Error');
    await expectScreenshot();
});

test('Incarnations: Empty', async ({mount, expectScreenshot, router}) => {
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');
    await router.use(operationEventsHandlerEmpty);
    await mount('pages/operations/OperationDetail/tabs/incarnations/__tests__/Incarnation/Empty');
    await expectScreenshot();
});
