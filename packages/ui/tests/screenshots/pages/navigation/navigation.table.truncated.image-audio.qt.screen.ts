import {expect, test} from '@playwright/test';
import {E2E_DIR, makeClusterUrl} from '../../../utils';
import {table} from '../../../widgets/TablePage';
import {queryPage} from '../../../widgets/QueryPage';

test('Query/Result: truncated image-audio', async ({page}) => {
    test.slow();
    await page.goto(makeClusterUrl(`navigation?path=${E2E_DIR}/tmp/table.truncated.image-audio`), {
        waitUntil: 'networkidle',
    });

    await page.setViewportSize({
        width: 1920,
        height: 1280,
    });

    await table(page).waitForTableContent('.navigation-table', 1);
    await table(page).openQueriesWidget();

    const query = queryPage(page);
    const resultTable = page.locator('.yql-result-table');

    await query.run();
    await query.getResultTBodyLocator().waitFor({state: 'visible'});
    await page.addStyleTag({content: '.yql-result-table { width: max-content; padding: 8px; }'});

    await expect(resultTable).toHaveScreenshot();

    const imageLoc = await query.showCellPreview(1, 2);
    const audioLoc = await query.showCellPreview(1, 3);

    await imageLoc.locator('img').waitFor({state: 'visible'});
    await audioLoc.locator('audio').waitFor({state: 'visible'});

    await page.$eval('.query-result-table', (element) => {
        element.scrollTop = 0;
        element.scrollLeft = 0;
    });

    await page.mouse.move(0, 0);

    await expect(resultTable).toHaveScreenshot();
});
