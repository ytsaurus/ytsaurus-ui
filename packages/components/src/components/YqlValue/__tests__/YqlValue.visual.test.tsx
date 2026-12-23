import {test} from '../../../../playwright-components/core';

import {yqlValueStoryBaseArgs, yqlValueVisualStoryCases} from '../yqlValueStorySetup';

for (const {testName, args} of yqlValueVisualStoryCases) {
    test(`YqlValue: ${testName}`, async ({mount, expectScreenshot}) => {
        const merged = {...yqlValueStoryBaseArgs, ...args};
        await mount('components/YqlValue/__tests__/YqlValue/Variants', {props: {merged}});
        await expectScreenshot();
    });
}
