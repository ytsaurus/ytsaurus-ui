import React from 'react';

import {expect, test} from '../../../playwright-components/core';
import {CliqueFamilyTestComponent} from './CliqueFamilyTestComponent';

test('clique families keep filters and controller actions separate in the same store', async ({
    mount,
    page,
}) => {
    const requests: {family: string; params: unknown}[] = [];
    await page.route('**/api/strawberry/*/test-cluster/stop', async (route) => {
        requests.push({
            family: new URL(route.request().url()).pathname.split('/')[3],
            params: route.request().postDataJSON().params,
        });
        await route.fulfill({json: {}});
    });
    const component = await mount(<CliqueFamilyTestComponent />);
    const filter = component.getByPlaceholder('Filter by alias name or id...');

    await test.step('edit independent filters without changing the route', async () => {
        await filter.fill('dq-filter');
        await component.getByRole('button', {name: 'CHYT', exact: true}).click();
        await expect(filter).toHaveValue('');
        await filter.fill('chyt-filter');
        await component.getByRole('button', {name: 'DQ', exact: true}).click();
        await expect(filter).toHaveValue('dq-filter');
    });

    await test.step('send actions using the provider family and preserve CHYT state', async () => {
        for (const family of ['dq', 'chyt']) {
            await component.getByRole('button', {name: family.toUpperCase(), exact: true}).click();
            await component.getByRole('button', {name: 'Stop selected clique'}).click();
            const dialog = page.getByRole('dialog');
            await dialog.getByRole('button', {name: 'Stop', exact: true}).click();
            await expect(dialog).toHaveCount(0);
        }
        expect(requests).toEqual([
            {family: 'dq', params: {alias: 'same-alias'}},
            {family: 'chyt', params: {alias: 'same-alias'}},
        ]);
        await expect(filter).toHaveValue('chyt-filter');
    });
});
