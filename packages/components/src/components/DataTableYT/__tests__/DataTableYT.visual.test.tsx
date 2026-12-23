import {test} from '../../../../playwright-components/core';

import {dataTableYTVisualCaseOrder} from '../dataTableYTStorySetup';

for (const caseId of dataTableYTVisualCaseOrder) {
    test(`DataTableYT: ${caseId}`, async ({mount, expectScreenshot}) => {
        await mount('components/DataTableYT/__tests__/DataTableYT/Variants', {props: {caseId}});
        await expectScreenshot();
    });
}
