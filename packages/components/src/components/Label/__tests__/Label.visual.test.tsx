import {test} from '../../../../playwright-components/core';

test('Label: Default', async ({mount, expectScreenshot}) => {
    await mount('components/Label/__tests__/Label/Default');
    await expectScreenshot();
});

test('Label: Success', async ({mount, expectScreenshot}) => {
    await mount('components/Label/__tests__/Label/Success');
    await expectScreenshot();
});

test('Label: Warning', async ({mount, expectScreenshot}) => {
    await mount('components/Label/__tests__/Label/Warning');
    await expectScreenshot();
});

test('Label: Danger', async ({mount, expectScreenshot}) => {
    await mount('components/Label/__tests__/Label/Danger');
    await expectScreenshot();
});

test('Label: Error', async ({mount, expectScreenshot}) => {
    await mount('components/Label/__tests__/Label/Error');
    await expectScreenshot();
});

test('Label: Info', async ({mount, expectScreenshot}) => {
    await mount('components/Label/__tests__/Label/Info');
    await expectScreenshot();
});

test('Label: Complementary', async ({mount, expectScreenshot}) => {
    await mount('components/Label/__tests__/Label/Complementary');
    await expectScreenshot();
});

test('Label: Misc', async ({mount, expectScreenshot}) => {
    await mount('components/Label/__tests__/Label/Misc');
    await expectScreenshot();
});

test('LabelOnOff: On', async ({mount, expectScreenshot}) => {
    await mount('components/Label/__tests__/Label/On');
    await expectScreenshot();
});

test('LabelOnOff: Off', async ({mount, expectScreenshot}) => {
    await mount('components/Label/__tests__/Label/Off');
    await expectScreenshot();
});

test('LabelOnOff: NoValue', async ({mount, expectScreenshot}) => {
    await mount('components/Label/__tests__/Label/NoValue');
    await expectScreenshot();
});
