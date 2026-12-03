import {test} from '../../../../../playwright-components/core';

import {dataTypeVisualStoryCaseOrder} from '../dataTypeStorySetup';

for (const key of dataTypeVisualStoryCaseOrder) {
    test(`DataType: ${key}`, async ({mount, expectScreenshot}) => {
        await mount('components/SchemaDataType/DataType/__tests__/DataType/Variants', {
            props: {caseId: key},
        });
        await expectScreenshot();
    });
}
