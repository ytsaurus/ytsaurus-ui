import {test} from '../../../playwright-components/core';

test('StatusLabel: AllStatusLabelStates', async ({mount, expectScreenshot}) => {
    await mount('components/StatusLabel/__tests__/StatusLabel/AllStatusLabelStates');
    await expectScreenshot();
});

test('StatusLabel: AllNavigationFlowStates', async ({mount, expectScreenshot}) => {
    await mount('components/StatusLabel/__tests__/StatusLabel/AllNavigationFlowStates');
    await expectScreenshot();
});

test('StatusLabel: WithPlaque', async ({mount, expectScreenshot}) => {
    await mount('components/StatusLabel/__tests__/StatusLabel/WithPlaque');
    await expectScreenshot();
});

test('StatusLabel: WithCustomText', async ({mount, expectScreenshot}) => {
    await mount('components/StatusLabel/__tests__/StatusLabel/WithCustomText');
    await expectScreenshot();
});

test('StatusLabel: WithoutIcon', async ({mount, expectScreenshot}) => {
    await mount('components/StatusLabel/__tests__/StatusLabel/WithoutIcon');
    await expectScreenshot();
});

test('StatusLabel: IconStateOverride', async ({mount, expectScreenshot}) => {
    await mount('components/StatusLabel/__tests__/StatusLabel/IconStateOverride');
    await expectScreenshot();
});

test('StatusLabel: StateOverride', async ({mount, expectScreenshot}) => {
    await mount('components/StatusLabel/__tests__/StatusLabel/StateOverride');
    await expectScreenshot();
});
