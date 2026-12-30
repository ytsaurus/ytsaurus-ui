import {GraphPO} from '@gravity-ui/graph/playwright';
import {expect, test} from '@playwright/test';
import {E2E_DIR, E2E_YSON_CYRILLIC_QUERY_ID, makeClusterUrl} from '../../utils';
import {mockYTApi} from '../../utils/network';
import {setUserSettings} from '../../utils/settings';
import {BasePage} from '../../widgets/BasePage';

const DEFAULT_QUERY_CLUSTER = 'ui';
const YSON_CYRILLIC_TITLES = [
    'Помощь на всех этапах',
    'Поиск помещения',
    'Собственный кол-центр',
    'Отзывы',
];

function replaceNbsps(str: string) {
    const re = new RegExp(String.fromCharCode(160), 'g');
    return str.replace(re, ' ');
}

class QueryTrackerPage extends BasePage {
    readonly newQueryButton = this.page.getByTestId('new-query-btn');
    readonly queryEditor = this.page.locator('.monaco-editor').nth(0);

    async openInputTable(graphSelector: string, tableName: string) {
        const graph = new GraphPO(this.page.locator(graphSelector));
        await graph.waitForReady();

        const inputId = await graph.evaluate((instance, name) => {
            // This query has one input. QueriesGraph calls it "Table", QueriesKit uses its YQL name.
            return instance.blocks
                .toJSON()
                .find((block) => block.name === 'Table' || block.name.includes(name))?.id;
        }, tableName);

        if (inputId === undefined) {
            throw new Error(`Input table ${tableName} is missing from the query plan`);
        }

        const [table] = await Promise.all([
            this.page.waitForEvent('popup'),
            graph.block(inputId).click(),
        ]);

        return table;
    }

    async fillQueryEditor(lines: string[]) {
        await this.queryEditor.click();
        await this.page.keyboard.press('ControlOrMeta+KeyA');

        for (const line of lines) {
            await this.page.keyboard.type(line);
        }
    }

    async type(userInput: string) {
        await this.page.keyboard.type(userInput);
    }

    async isQueryEditorEmpty() {
        await expect(this.page.locator('.view-line')).toHaveCount(1);
    }

    async isQueryEditorNotEmpty() {
        await expect(this.page.locator('.view-line')).toHaveCount(1);
    }

    async clickOnNewQueryButton() {
        await this.newQueryButton.click();
    }

    async confirmClickOnNewQueryButton() {
        await this.page.getByTestId('modal-confirm').click();
    }

    async selectFirstQueryInHistory() {
        await this.page.locator('.yt-queries-history-list__item').nth(0).click();
    }

    async verifyQueryResultTable() {
        await expect(this.page.locator('.query-result-table')).toBeVisible({timeout: 60_000});
    }

    async isQueryResultTableHide() {
        await expect(this.page.locator('.query-result-table')).toBeHidden();
    }

    async getQueryText() {
        const text = await this.page.locator('.view-lines.monaco-mouse-cursor-text').innerText();
        return replaceNbsps(text);
    }

    async waitForSuggest(suggest: string) {
        await expect(this.page.getByLabel(suggest, {exact: true})).toBeVisible();
    }

    async clickToSuggest(suggest: string) {
        return this.page.getByLabel(suggest, {exact: true}).click();
    }

    async setCursor(position: number) {
        await this.queryEditor.click();

        if (process.platform === 'darwin') {
            await this.page.keyboard.press('Meta+ArrowLeft');
        } else {
            await this.page.keyboard.press('Home');
        }

        for (let i = 0; i < position; i++) {
            await this.page.keyboard.press('ArrowRight');
        }
    }

    async waitForText(text: string | RegExp) {
        const locator = this.page.locator('.view-lines.monaco-mouse-cursor-text');

        await expect(locator).toHaveText(text);
    }

    async selectCluster(cluster: string) {
        await this.page.getByTestId('query-cluster-selector').click();
        await this.page
            .getByTestId('query-cluster-item-name')
            .getByText(cluster, {exact: true})
            .click();
    }
}

test('@QueryTracker: first run uses the displayed YQL version', async ({page}) => {
    const version = '2025.05';
    await mockYTApi(page, 'getQueryTrackerInfo', {
        engines_info: {yql: {available_yql_versions: [version], default_yql_ui_version: version}},
    });

    await page.goto(makeClusterUrl('queries'));
    await expect(page.getByText(version, {exact: true})).toBeVisible();
    await new QueryTrackerPage({page}).fillQueryEditor(['SELECT 1;']);

    const response = page.waitForResponse('**/get_query');
    await page.getByTestId('qt-run').click();
    const {settings} = await (await response).json();
    expect(settings.yql_version).toBe(version);
});

test('@QueryTracker: Click on a new query button should clear query', async ({page}) => {
    await page.goto(makeClusterUrl('queries'));

    const queryTrackerPage = new QueryTrackerPage({page});

    await queryTrackerPage.fillQueryEditor(['SELECT * FROM "//tmp/static-table"\n', 'LIMIT 20;\n']);
    await queryTrackerPage.clickOnNewQueryButton();
    await queryTrackerPage.confirmClickOnNewQueryButton();
    await queryTrackerPage.isQueryEditorEmpty();
});

test('@QueryTracker: Click on a new query button should reset current query', async ({page}) => {
    await page.goto(makeClusterUrl('queries'));

    await page.waitForLoadState('networkidle');

    const queryTrackerPage = new QueryTrackerPage({page});
    await queryTrackerPage.fillQueryEditor(['SELECT * FROM "//tmp/static-table"\n', 'LIMIT 20;\n']);
    await queryTrackerPage.clickOnNewQueryButton();
    await queryTrackerPage.confirmClickOnNewQueryButton();
    await queryTrackerPage.isQueryResultTableHide();
    await expect(page).toHaveURL(new RegExp(/\/queries\/?$/gm));
});

test('@QueryTracker: Click on the new query button in the queries widget should reset to the current query', async ({
    page,
}) => {
    await page.goto(makeClusterUrl(`navigation?navmode=content&path=${E2E_DIR}/static-table`));

    await page.getByTitle('Open Queries widget').click();

    const queryTrackerPage = new QueryTrackerPage({page});

    await queryTrackerPage.waitForText(/\/static-table/);
    const queryText = await queryTrackerPage.getQueryText();

    await queryTrackerPage.fillQueryEditor(['SELECT * FROM "//tmp/test-table"\n']);
    await queryTrackerPage.clickOnNewQueryButton();
    await queryTrackerPage.confirmClickOnNewQueryButton();

    await queryTrackerPage.waitForText(/\/static-table/);
    const resetQueryText = await queryTrackerPage.getQueryText();

    await expect(resetQueryText).toBe(queryText);
});

for (const {name, graphSelector, useNewView} of [
    {name: 'QueriesGraph', graphSelector: '.yq-queries-graph', useNewView: false},
    {name: 'QueriesKit', graphSelector: '.yt-querieskit-progress-tab', useNewView: true},
]) {
    test(`@QueryTracker: ${name} opens the input table in a new tab`, async ({page}) => {
        test.slow();
        test.skip(
            !E2E_YSON_CYRILLIC_QUERY_ID,
            'E2E_YSON_CYRILLIC_QUERY_ID is missing (re-run e2e:localmode:init)',
        );

        const tracker = new QueryTrackerPage({page});
        await test.step('Open the query plan', async () => {
            await page.goto(makeClusterUrl(`queries/${E2E_YSON_CYRILLIC_QUERY_ID}`));
            const progressTab = page.getByRole('tab', {name: 'Progress', exact: true});
            await expect(progressTab).toBeVisible({timeout: 30_000});

            await setUserSettings(page, 'global::queryTracker::useNewGraphView', true);
            await setUserSettings(page, 'global::queryTracker::useNewQueriesView', useNewView);
            await progressTab.click();
        });

        await test.step('Click the input node and verify the Navigation URL', async () => {
            const tableName = 'yson-cyrillic-table';
            const table = await tracker.openInputTable(graphSelector, tableName);
            await expect(table).toHaveURL(
                (url) =>
                    url.pathname === `/${DEFAULT_QUERY_CLUSTER}/navigation` &&
                    url.searchParams.get('path') === `${E2E_DIR}/tmp/${tableName}`,
            );
        });
    });
}

test('@QueryTracker: Cyrillic in Yson query result is decoded correctly', async ({page}) => {
    test.slow();

    test.skip(
        !E2E_YSON_CYRILLIC_QUERY_ID,
        'E2E_YSON_CYRILLIC_QUERY_ID is missing (re-run e2e:localmode:init)',
    );

    await page.goto(makeClusterUrl(`queries/${E2E_YSON_CYRILLIC_QUERY_ID}`));

    const queryTrackerPage = new QueryTrackerPage({page});
    await queryTrackerPage.verifyQueryResultTable();

    const resultTable = page.locator('.query-result-table');
    for (const title of YSON_CYRILLIC_TITLES) {
        await expect(resultTable).toContainText(title);
    }
});

test('@QueryTracker: Cyrillic in a truncated Utf8 result', async ({page}) => {
    test.slow();

    const queryId = process.env.E2E_TRUNCATED_UTF8_QUERY_ID;
    test.skip(!queryId, 'E2E_TRUNCATED_UTF8_QUERY_ID is missing (re-run e2e:localmode:init)');

    await page.goto(makeClusterUrl(`queries/${queryId}`));

    const queryTrackerPage = new QueryTrackerPage({page});
    await queryTrackerPage.verifyQueryResultTable();

    const result = page.locator('.query-result-table');
    await expect(result).toContainText('Привет, мир!');
    await result.getByText('Привет, мир!').hover();
    await expect(result.getByTestId('query:reqult:show-preview')).toBeVisible();
});

test.describe('@QueryTracker: Suggest scenarios', () => {
    let queryTrackerPage: QueryTrackerPage;

    test.beforeEach(async ({page}) => {
        queryTrackerPage = new QueryTrackerPage({page});
        await queryTrackerPage.page.goto(makeClusterUrl('queries'));
        await queryTrackerPage.selectCluster(DEFAULT_QUERY_CLUSTER);
    });

    test.describe('Base suggest and cursor position', () => {
        test(`After typing SELECT * FROM  we expect next suggest: \`//\` with cursor should be right after \`//`, async () => {
            await queryTrackerPage.fillQueryEditor(['SELECT * FROM ']);

            await queryTrackerPage.clickToSuggest('`//`, Snippet');

            await queryTrackerPage.waitForText('SELECT * FROM `//`');

            await queryTrackerPage.type('cursor_position');

            await queryTrackerPage.waitForText('SELECT * FROM `//cursor_position`');
        });

        test('Type "SELECT * FROM `", click to "//" suggest, type "cursor_position", expect to see "SELECT * FROM `//cursor_position`"', async () => {
            await queryTrackerPage.fillQueryEditor(['SELECT * FROM `']);

            await queryTrackerPage.waitForText('SELECT * FROM ``');

            await queryTrackerPage.clickToSuggest('//, Snippet');

            await queryTrackerPage.type('cursor_position');

            await queryTrackerPage.waitForText('SELECT * FROM `//cursor_position`');
        });

        test(`After typing \` we expect to get \`\` with cursor after \``, async () => {
            await queryTrackerPage.fillQueryEditor(['SELECT * FROM `']);

            await queryTrackerPage.waitForText('SELECT * FROM ``');

            await queryTrackerPage.type('cursor_position');

            await queryTrackerPage.waitForText('SELECT * FROM `cursor_position`');
        });
    });

    test.describe('Directory content suggest', () => {
        test(`After typing \`//\` we expect next suggest: tmp`, async () => {
            await queryTrackerPage.fillQueryEditor(['SELECT * FROM `']);

            await queryTrackerPage.waitForText('SELECT * FROM ``');

            await queryTrackerPage.type('//');

            await queryTrackerPage.clickToSuggest('tmp, Folder');

            await queryTrackerPage.waitForText('SELECT * FROM `//tmp`');
        });

        test(`After typing \`//tm\` we expect next suggest: tmp`, async () => {
            await queryTrackerPage.fillQueryEditor(['SELECT * FROM `']);

            await queryTrackerPage.waitForText('SELECT * FROM ``');

            await queryTrackerPage.type('//tm');

            await queryTrackerPage.clickToSuggest('tmp, Folder');

            await queryTrackerPage.waitForText('SELECT * FROM `//tmp`');
        });
    });

    test.describe('Table columns suggest', () => {
        test(`When we make a select from table we can get columns suggest`, async () => {
            const query = `SELECT from \`${E2E_DIR}/static-table\``;

            await queryTrackerPage.fillQueryEditor([query]);

            await queryTrackerPage.setCursor('SELECT'.length);

            await queryTrackerPage.type(' ');

            await queryTrackerPage.waitForSuggest(
                `empty (\`${E2E_DIR}/static-table\`), Column, Field`,
            );

            await queryTrackerPage.waitForSuggest(
                `key (\`${E2E_DIR}/static-table\`), Column, Field`,
            );

            await queryTrackerPage.waitForSuggest(
                `value (\`${E2E_DIR}/static-table\`), Column, Field`,
            );
        });
    });
});
