import {YTApiId} from '../../../../../../../shared/constants/yt-api-id';
import {expect, test} from '../../../../../../playwright-components/core/ytApiFixtures';
import {mockYTApi} from '../../../../../../playwright-components/core/mockYTApi';
import {dashboardQuery} from '../__stories__/fixtures';

function deferred() {
    let resolve!: () => void;
    const promise = new Promise<void>((done) => {
        resolve = done;
    });
    return {promise, resolve};
}

test('ChartsTab: reopening during save preserves edits in the next write', async ({
    mount,
    router,
    ytApiRequests,
}) => {
    const started = deferred();
    const release = deferred();
    let firstWrite = true;
    await router.use(
        mockYTApi(YTApiId.getQuery, {data: dashboardQuery}),
        mockYTApi(YTApiId.alterQuery, async () => {
            if (firstWrite) {
                firstWrite = false;
                started.resolve();
                await release.promise;
            }
            return Response.json({});
        }),
    );
    const component = await mount(
        'pages/query-tracker/querieskit/QueryResults/ChartsTab/__tests__/ChartsTab/Lifecycle',
    );

    await test.step('Delete the first chart and reopen before persistence completes', async () => {
        await expect(component.getByText('First', {exact: true})).toBeVisible();
        await component.getByRole('button', {name: 'Delete', exact: true}).first().click();
        await started.promise;
        await component.getByRole('button', {name: 'Close charts'}).click();
        await component.getByRole('button', {name: 'Open charts'}).click();
        await expect(component.getByText('First', {exact: true})).toHaveCount(0);
        await expect(component.getByText('Saving charts…', {exact: true})).toBeVisible();
    });

    await test.step('Delete the second chart without restoring the first chart', async () => {
        await component.getByRole('button', {name: 'Delete', exact: true}).first().click();
        await expect(component.getByText('Second', {exact: true})).toHaveCount(0);
        release.resolve();
        await expect(component.getByText('Saving charts…', {exact: true})).toHaveCount(0);
        await expect(component.getByText('Third', {exact: true})).toBeVisible();
        await expect(component.getByText('First', {exact: true})).toHaveCount(0);
        const writes = ytApiRequests.filter(({id}) => id === YTApiId.alterQuery);
        expect(writes).toHaveLength(2);
        expect(writes[1].parameters).toMatchObject({
            annotations: {
                dashboardChartsConfig: {
                    results: {0: {charts: [{id: 'Third'}]}},
                },
            },
        });
    });
});

test('ChartsTab: a failed save survives closing and allows retry', async ({
    mount,
    router,
    ytApiRequests,
}) => {
    const started = deferred();
    const release = deferred();
    let fail = true;
    await router.use(
        mockYTApi(YTApiId.getQuery, {data: dashboardQuery}),
        mockYTApi(YTApiId.alterQuery, async () => {
            if (fail) {
                started.resolve();
                await release.promise;
                return Response.json({code: 500, message: 'Save failed'}, {status: 500});
            }
            return Response.json({});
        }),
    );
    const component = await mount(
        'pages/query-tracker/querieskit/QueryResults/ChartsTab/__tests__/ChartsTab/Lifecycle',
    );
    await component.getByRole('button', {name: 'Delete', exact: true}).first().click();
    await started.promise;
    await component.getByRole('button', {name: 'Close charts'}).click();
    release.resolve();
    await component.getByRole('button', {name: 'Open charts'}).click();
    await expect(component.getByText('Failed to save charts', {exact: true})).toBeVisible();
    await expect(component.getByText('First', {exact: true})).toHaveCount(0);

    fail = false;
    await component.getByRole('button', {name: 'Retry', exact: true}).click();
    await expect(component.getByText('Failed to save charts', {exact: true})).toHaveCount(0);
    await expect(component.getByText('Saving charts…', {exact: true})).toHaveCount(0);
    await expect(component.getByText('First', {exact: true})).toHaveCount(0);
    await expect(component.getByText('Second', {exact: true})).toBeVisible();
    const writes = ytApiRequests.filter(({id}) => id === YTApiId.alterQuery);
    expect(writes).toHaveLength(2);
    expect(writes[1].parameters).toMatchObject({
        annotations: {
            dashboardChartsConfig: {
                results: {0: {charts: [{id: 'Second'}, {id: 'Third'}]}},
            },
        },
    });
});
