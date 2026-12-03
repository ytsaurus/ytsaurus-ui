import {test} from '../../../../playwright-components/core';

import {
    type TextVisualCase,
    type TextVisualComponentName,
    textVisualStoryCases,
} from '../textStorySetup';

for (const [componentName, componentCases] of Object.entries(textVisualStoryCases) as Array<
    [TextVisualComponentName, Record<string, TextVisualCase<TextVisualComponentName>>]
>) {
    for (const [caseId, caseData] of Object.entries(componentCases)) {
        test(`${componentName}: ${caseId}`, async ({mount, expectScreenshot}) => {
            const innerStyle = 'wrapperStyle' in caseData ? caseData.wrapperStyle : undefined;

            await mount('components/Text/__tests__/Text/Variants', {
                props: {componentName, caseData, innerStyle},
            });

            await expectScreenshot();
        });
    }
}
