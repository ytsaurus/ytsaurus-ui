import {type Page, expect, test} from '@playwright/test';
import {MOCK_DATE, makeClusterUrl} from '../../../utils';
import {BasePage} from '../../../widgets/BasePage';
import {replaceInnerHtml} from '../../../utils/dom';
import {waitForStoreWithoutActions} from '../../../utils/store';

class OperationsPage extends BasePage {
    async waitForRunningOperation() {
        await this.page.waitForSelector(
            '.operations-list__table-item_type_progress :text("Running")',
        );
    }

    async replaceListTimes() {
        await replaceInnerHtml(this.page, {
            '.operations-list__item-start-time-human': '000 minutes ago',
            '.operations-list__item-start-time-default': '01 Jan 1970 00:00:00',
            '.operations-list__item-duration': '00:00:00',
        });
    }

    async replaceMetaData() {
        await waitForStoreWithoutActions(this.page);
        await replaceInnerHtml(this.page, {
            '.meta-table-item__value_key_id .meta-table-item__id .g-text':
                '00000000-11111111-22222-33333333',
            '.meta-table-item__value_key_started .meta-table-item__time': '01 Jan 1970 00:00:00',
            '.meta-table-item__value_key_duration .meta-table-item__time': '00:00:00',
        });
    }

    async replaceDetailsSectionData() {
        await replaceInnerHtml(this.page, {
            '.meta-table-item__value_key_hostname': 'my-host.my-domain',
            '.meta-table-item__value_key_pid': '00.00.00',
            '.meta-table-item__value_key_platform': 'unknown',
            '.meta-table-item__value_key_user': 'guest',
            '.meta-table-item__value_key_python_version': '00.00.00',
            '.meta-table-item__value_key_wrapper_version': '00.00.00',
            '.meta-table-item__value_key_command .unipika .string': {
                regex: "span>'?[^>]+/yt'? vanilla ",
                replacement: 'span>/usr/bin/local/yt vanilla ',
            },
        });
    }

    async replaceJobsData() {
        await replaceInnerHtml(this.page, {
            '.operation-detail-jobs__id-job-link': '00000000-11111111-22222-33333333',
            '.operation-detail-jobs__start-time :nth-child(1)': '01 Jan 1970',
            '.operation-detail-jobs__start-time :nth-child(2)': '00:00:00',
            '.operation-detail-jobs__table-item_type_duration': '00:00:00',
        });
    }

    async waitForStatisticsRows() {
        await this.page.waitForSelector('.elements-table__row :text("meta_bytes_read_from_disk")');
    }
}

const operationsPage = (page: Page) => new OperationsPage({page});

test('Operations - List', async ({page}) => {
    await page.clock.install({time: MOCK_DATE});
    await page.goto(makeClusterUrl(`operations`));

    await operationsPage(page).waitForRunningOperation();
    await operationsPage(page).replaceListTimes();

    await expect(page).toHaveScreenshot();
});

test('Operation - Details', async ({page}) => {
    await page.clock.install({time: MOCK_DATE});
    await page.goto(makeClusterUrl(`operations/*long-operation`));

    await operationsPage(page).replaceMetaData();
    await operationsPage(page).replaceDetailsSectionData();

    await expect(page).toHaveScreenshot();
});

test('Operation - Statistics', async ({page}) => {
    await page.clock.install({time: MOCK_DATE});
    await page.goto(makeClusterUrl(`operations/*long-operation/statistics`));

    await page.waitForTimeout(5000);

    await operationsPage(page).waitForStatisticsRows();
    await operationsPage(page).waitForFixedBoundingClientRect('.operations', {iterationDelay: 500});
    await operationsPage(page).replaceMetaData();

    await page.mouse.wheel(0, -1000); // scroll back for autofocused offset
    await operationsPage(page).waitForFixedTableColumnWidths('.operation-statistics__table');

    await expect(page).toHaveScreenshot();
});

test('Operation - Jobs', async ({page}) => {
    await page.clock.install({time: MOCK_DATE});
    await page.goto(makeClusterUrl(`operations/*long-operation/jobs`));

    await operationsPage(page).replaceMetaData();
    await operationsPage(page).replaceJobsData();

    await expect(page).toHaveScreenshot();
});
