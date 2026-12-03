import {test} from '../../../../playwright-components/core';

import {metaTableVisualCaseOrder} from '../metaTableVisualCases';

for (const example of metaTableVisualCaseOrder) {
    test(`MetaTable: ${example}`, async ({mount, expectScreenshot}) => {
        await mount('components/MetaTable/__tests__/MetaTable/Variants', {props: {example}});
        await expectScreenshot();
    });
}
