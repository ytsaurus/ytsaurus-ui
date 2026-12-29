import React from 'react';
import {http} from 'msw';
import {ThemeProvider} from '@gravity-ui/uikit';
import {type Page} from '@playwright/test';

import {expect, test} from '../../../../../playwright-components/core';
import {PipelineDynamicSpecStories} from '../__stories__';
import {MonacoHoverProbe} from './MonacoHoverProbe';
import {
    PATCH_ID,
    VERSION,
    authorsSnapshot,
    blameSnapshot,
    dynamicSpecHandler,
    fourChangesSnapshot,
    largePatchSnapshot,
    legacyHandler,
    markdownHandler,
    optionalFieldSnapshot,
    requestParameters,
    snapshot,
    unsupportedHandler,
    zeroDiffSnapshot,
} from '../__stories__/mocks';

test.beforeEach(async ({router}) => {
    await router.use(markdownHandler);
});

async function replaceEditorContent(page: Page, text: string) {
    const editor = page.getByRole('dialog').getByRole('textbox', {name: 'Editor content'});
    await page.getByRole('dialog').locator('.monaco-editor .view-lines').first().click();
    await expect(editor).toBeFocused();
    const modifier = await page.evaluate(() =>
        navigator.userAgent.includes('Macintosh') ? 'Meta' : 'Control',
    );
    await page.keyboard.press(`${modifier}+A`);
    await page.keyboard.press('Backspace');
    await page.keyboard.insertText(text);
}

for (const theme of ['light', 'dark'] as const) {
    for (const view of ['effective', 'patches'] as const) {
        test(`PipelineDynamicSpec: patch authors ${view} ${theme}`, async ({
            mount,
            page,
            router,
            expectScreenshot,
        }) => {
            await router.use(dynamicSpecHandler(authorsSnapshot));
            await mount(<PipelineDynamicSpecStories.Authors />);
            const blame = page.locator('[data-qa="dynamic-spec-blame"]');
            const commit = {name: 'abc12345', exact: true};
            const commitUrl = 'https://example.com/commit/abc12345def67890abc12345def67890abc12345';
            const revision = {name: 'r12345', exact: true};
            const href = 'https://example.com/revisions/r12345';
            const annotation = blame.filter({hasText: 'First patch'});
            await expect(annotation).toHaveText('(alice) First patch');
            await expect(annotation).toHaveAttribute('title', '(alice) First patch');
            await expect(annotation.getByRole('link')).toHaveCount(0);
            if (view === 'patches') {
                await page.getByRole('radio', {name: 'Patches', exact: true}).click();
                const first = page.getByRole('row').filter({hasText: PATCH_ID});
                const second = page.getByRole('row').filter({hasText: VERSION});
                const cells = first.getByRole('cell');
                await expect(cells.nth(2)).toHaveText('First patch');
                await expect(cells.nth(3)).toHaveText('alice');
                const buildLinks = cells.nth(4).getByRole('link');
                await expect(buildLinks).toHaveText(['abc12345', 'r12345']);
                const [commitBox, revisionBox] = await buildLinks.evaluateAll((links) =>
                    links.map((link) => link.getBoundingClientRect().toJSON()),
                );
                expect(revisionBox.top).toBeGreaterThanOrEqual(commitBox.bottom);
                expect(revisionBox.left).toBe(commitBox.left);
                await expect(cells.nth(4).getByRole('link', commit)).toHaveAttribute(
                    'href',
                    commitUrl,
                );
                await expect(cells.nth(4).getByRole('link', revision)).toHaveAttribute(
                    'href',
                    href,
                );
                const legacyCells = second.getByRole('cell');
                await expect(legacyCells.nth(3)).toHaveText('—');
                await expect(legacyCells.nth(4)).toHaveText('—');
                await expect(legacyCells.nth(4).getByRole('link')).toHaveCount(0);
                await expect(second.getByRole('link', {name: 'YTFRONT-6091'})).toBeVisible();
            }
            await expectScreenshot({themes: [theme]});
            await page.getByRole('radio', {name: 'Base', exact: true}).click();
            await expect(blame).toHaveCount(0);
        });
    }
}

test('PipelineDynamicSpec: patches show each available build link independently', async ({
    mount,
    page,
    router,
}) => {
    await router.use(
        dynamicSpecHandler({
            ...blameSnapshot,
            patches: [
                {...authorsSnapshot.patches[0], revision_url: undefined},
                {
                    ...authorsSnapshot.patches[1],
                    revision_url: authorsSnapshot.patches[0].revision_url,
                },
            ],
        }),
    );
    await mount(<PipelineDynamicSpecStories.Authors />);
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    const cells = page.getByRole('row').filter({hasText: PATCH_ID}).getByRole('cell');
    await expect(cells.nth(3)).toHaveText('alice');
    await expect(cells.nth(4).getByRole('link')).toHaveText(['abc12345']);
    const legacy = page.getByRole('row').filter({hasText: VERSION}).getByRole('cell').nth(4);
    await expect(legacy.getByRole('link')).toHaveText(['r12345']);
});

test('PipelineDynamicSpec: revision links preserve the href supplied by the backend', async ({
    mount,
    page,
    router,
}) => {
    const patch = {
        ...authorsSnapshot.patches[0],
        commit_url: 'vcs://repository/commit/abc12345def',
        revision_url: '../revisions/r12345',
    };
    await router.use(
        dynamicSpecHandler({
            ...authorsSnapshot,
            patches: [patch, {...authorsSnapshot.patches[1], revision_url: 'https://'}],
        }),
    );
    await mount(<PipelineDynamicSpecStories.Authors />);
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    const cell = page.getByRole('row').filter({hasText: PATCH_ID}).getByRole('cell').nth(4);
    await expect(cell.getByRole('link', {name: 'abc12345'})).toHaveAttribute(
        'href',
        patch.commit_url,
    );
    await expect(cell.getByRole('link', {name: 'r12345'})).toHaveAttribute(
        'href',
        patch.revision_url,
    );
    const other = page.getByRole('row').filter({hasText: VERSION}).getByRole('cell').nth(4);
    await expect(other.getByRole('link')).toHaveAttribute('href', 'https://');
});

test('PipelineDynamicSpec: blame omits missing author and comment', async ({
    mount,
    page,
    router,
}) => {
    const patch = {...authorsSnapshot.patches[0], comment: undefined};
    await router.use(
        dynamicSpecHandler({
            ...blameSnapshot,
            blame: {
                '/computations/noop/options/changed': patch,
                '/computations/noop/batch_duration': {...patch, author: undefined},
            },
        }),
    );
    await mount(<PipelineDynamicSpecStories.Authors />);
    const blame = page.locator('[data-qa="dynamic-spec-blame"]');
    await expect(blame).toHaveText(['(alice)']);
});

test('PipelineDynamicSpec: effective patch blame', async ({mount, page, router}) => {
    await router.use(dynamicSpecHandler(blameSnapshot));
    await mount(<PipelineDynamicSpecStories.Blame />);
    const blame = page.locator('[data-qa="dynamic-spec-blame"]');
    await test.step('Only changed fields show the patch that supplied their effective value', async () => {
        await expect(blame).toHaveCount(3);
        await expect(blame.filter({hasText: 'First patch'})).toHaveCount(1);
        await expect(blame.filter({hasText: 'Second patch'})).toHaveCount(2);
        await expect(page.getByText('9', {exact: true})).toBeVisible();
        await expect(page.getByRole('button', {name: /^Edit \//})).toHaveCount(0);
    });
    await test.step('A legacy patch shows only its comment and preserves Markdown links', async () => {
        const annotation = blame.filter({hasText: 'Second patch'}).first();
        await expect(annotation.getByRole('link', {name: 'YTFRONT-6091'})).toHaveAttribute(
            'href',
            'https://st.yandex-team.ru/YTFRONT-6091',
        );
        await expect(annotation).not.toContainText('[YTFRONT-6091](');
        await expect(annotation).toHaveText('Second patch YTFRONT-6091');
    });
    await test.step('Base has no patch blame', async () => {
        await page.getByRole('radio', {name: 'Base', exact: true}).click();
        await expect(page.getByText('1000', {exact: true}).first()).toBeVisible();
        await expect(blame).toHaveCount(0);
    });
});

test('PipelineDynamicSpec: Monaco hover still works after patch editors are disposed', async ({
    mount,
    page,
    router,
}) => {
    let baseReads = 0;
    await router.use(
        http.put('*/api/v4/flow_execute', async ({request}) => {
            if (
                requestParameters(request).flow_command === 'get-pipeline-dynamic-spec' &&
                (await request.clone().json()).view === 'base'
            ) {
                baseReads++;
            }
        }),
        dynamicSpecHandler(fourChangesSnapshot),
    );
    await mount(
        <>
            <PipelineDynamicSpecStories.FourChanges />
            <MonacoHoverProbe />
        </>,
    );
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    const editors = page.getByTestId('dynamic-spec-patch-diff').locator('.monaco-diff-editor');
    const toggles = page.getByRole('button', {name: /^(Show|Hide) diff$/});
    await toggles.first().click();
    await toggles.last().click();
    await expect(editors).toHaveCount(2);
    expect(baseReads).toBe(1);
    await toggles.first().click();
    await expect(editors).toHaveCount(1);
    await page.getByRole('radio', {name: 'Base', exact: true}).click();
    await expect(editors).toHaveCount(0);
    await page.getByRole('button', {name: 'Create hover'}).click();
    await expect(page.getByText('Hover created', {exact: true})).toBeVisible();
});

for (const scenario of ['version change', 'read error'] as const) {
    test(`PipelineDynamicSpec: patch preview stays available after a base ${scenario}`, async ({
        mount,
        page,
        router,
    }) => {
        await router.use(
            http.put('*/api/v4/flow_execute', async ({request}) => {
                if (requestParameters(request).flow_command !== 'get-pipeline-dynamic-spec') return;
                if ((await request.clone().json()).view !== 'base') return;
                return scenario === 'version change'
                    ? Response.json({version: '1923307469208162015', spec: {}})
                    : Response.json({code: 1, message: 'Base read failed'}, {status: 500});
            }),
            dynamicSpecHandler(snapshot),
        );
        await mount(<PipelineDynamicSpecStories.Patches />);
        await page.getByRole('radio', {name: 'Patches', exact: true}).click();
        const row = page.getByRole('row').filter({hasText: PATCH_ID});
        const preview = row.getByRole('region', {name: 'Hide preview'});
        await expect(preview).toContainText('1001');
        await row.getByRole('button', {name: 'Show diff'}).click();
        await expect(row.getByRole('region', {name: 'Hide diff'})).toContainText(
            scenario === 'version change' ? 'The specification changed' : 'Base read failed',
        );
        await expect(row.getByTestId('dynamic-spec-patch-diff')).toHaveCount(0);
        await expect(preview).toContainText('1001');
    });
}

test('PipelineDynamicSpec: a refresh keeps an unchanged diff editor mounted', async ({
    mount,
    page,
    router,
}) => {
    await router.use(dynamicSpecHandler(snapshot));
    await mount(<PipelineDynamicSpecStories.Patches />);
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    await page
        .getByRole('button', {name: /^(Show|Hide) diff$/})
        .first()
        .click();
    const diff = page.getByTestId('dynamic-spec-patch-diff').first();
    await expect(diff.locator('.line-insert').first()).toBeVisible();
    const editor = await diff.locator('.monaco-diff-editor').elementHandle();
    const timestamp = '2026-11-02T18:00:00Z';
    await page.evaluate(
        (data) => {
            (
                window as typeof window & {store: {dispatch: (action: unknown) => unknown}}
            ).store.dispatch({
                type: 'flow.dynamicSpec/onSuccess',
                payload: {data, supported_features: ['dynamic_spec_patches']},
            });
        },
        {
            patches: [{...snapshot.patches[0], timestamp}, ...snapshot.patches.slice(1)],
            version: snapshot.version,
        },
    );
    await expect(page.getByRole('row').filter({hasText: PATCH_ID}).locator('time')).toHaveAttribute(
        'datetime',
        timestamp,
    );
    expect(await editor?.evaluate((node) => node.isConnected)).toBe(true);
});

test('PipelineDynamicSpec: changing the theme preserves the diff scroll position', async ({
    mount,
    page,
    router,
}) => {
    await router.use(dynamicSpecHandler(largePatchSnapshot));
    await page.emulateMedia({colorScheme: 'light'});
    await mount(
        <ThemeProvider theme="system">
            <PipelineDynamicSpecStories.LargePatch />
        </ThemeProvider>,
    );
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    await page.getByRole('button', {name: 'Show diff'}).first().click();
    const diff = page.getByTestId('dynamic-spec-patch-diff');
    const longLine = diff.locator('.modified .view-line').filter({hasText: 'option_23'});
    await longLine.hover({position: {x: 5, y: 5}});
    await page.mouse.wheel(400, 0);
    const slider = diff.locator('.modified .scrollbar.horizontal .slider');
    const sliderLeft = () => slider.evaluate((node: HTMLElement) => node.offsetLeft);
    await expect.poll(sliderLeft).toBeGreaterThan(0);
    const before = await sliderLeft();
    await page.emulateMedia({colorScheme: 'dark'});
    await expect(diff.locator('.modified .monaco-editor')).toHaveClass(/vs-dark/);
    expect(await sliderLeft()).toBe(before);
});

test('PipelineDynamicSpec: mounts patch editors near the viewport and keeps row heights on scroll', async ({
    mount,
    page,
    router,
}) => {
    test.slow();
    const patches = Array.from({length: 80}, (_, index) => ({
        ...snapshot.patches[0],
        patch_id: String(index + 1),
    }));
    await router.use(dynamicSpecHandler({...snapshot, patches}));
    await mount(<PipelineDynamicSpecStories.Patches />);
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    const toggles = page.getByRole('button', {name: /^(Show|Hide) diff$/});
    await expect(toggles).toHaveCount(patches.length);
    const editors = page.getByTestId('dynamic-spec-patch-diff');
    await expect(editors).toHaveCount(0);
    await toggles.first().click();
    const first = editors.first();
    await expect(first.locator('.line-insert').first()).toBeVisible();
    const height = await first.evaluate((element) => element.clientHeight);
    await toggles.last().click();
    const last = editors.last();
    await last.scrollIntoViewIfNeeded();
    await expect(last.locator('.line-insert').first()).toBeVisible();
    await expect(first.locator('.monaco-diff-editor')).toHaveCount(0);
    expect(await first.evaluate((element) => element.clientHeight)).toBe(height);
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.line-insert').first()).toBeVisible();
    await expect(last.locator('.monaco-diff-editor')).toHaveCount(0);
});

for (const theme of ['light', 'dark'] as const) {
    test(`PipelineDynamicSpec: inline YSON patch diff ${theme}`, async ({
        mount,
        page,
        router,
        expectScreenshot,
    }) => {
        test.slow();
        const reads: Array<string> = [];
        await router.use(
            http.put('*/api/v4/flow_execute', async ({request}) => {
                const {flow_command} = requestParameters(request);
                if (flow_command === 'get-pipeline-dynamic-spec') {
                    const {view} = (await request.clone().json()) as {view: string};
                    reads.push(view);
                } else if (flow_command === 'get-pipeline-dynamic-spec-patches') {
                    reads.push('patches');
                }
            }),
            dynamicSpecHandler(fourChangesSnapshot),
        );
        await mount(
            <ThemeProvider theme={theme}>
                <PipelineDynamicSpecStories.FourChanges />
            </ThemeProvider>,
        );
        await test.step('Effective remains readable without inline editing or blame', async () => {
            await expect(page.getByRole('radio', {name: 'Effective', exact: true})).toBeChecked();
            await expect(
                page.getByRole('button', {name: 'Edit dynamic specification'}),
            ).toBeVisible();
            await expect(page.getByRole('button', {name: /^Edit \//})).toHaveCount(0);
            expect(reads).toEqual(['effective']);
        });
        await test.step('Base and Patches show their own values', async () => {
            await page.getByRole('radio', {name: 'Base', exact: true}).click();
            await expect(page.getByText('100', {exact: true}).first()).toBeVisible();
            expect(reads).toEqual(['effective', 'base']);
            await page.getByRole('radio', {name: 'Patches', exact: true}).click();
            await expect(page.getByRole('row').first().getByRole('cell')).toHaveText([
                'Patch ID',
                'Patch',
                'Comment',
                'Author',
                'Revision',
                'Time',
                '',
            ]);
            expect(reads).toEqual(['effective', 'base', 'patches']);
            const first = page.getByRole('row').filter({hasText: PATCH_ID});
            const second = page.getByRole('row').filter({hasText: VERSION});
            const toggle = second.getByRole('button', {name: /^(Show|Hide) diff$/});
            await expect(page.getByTestId('dynamic-spec-patch-diff')).toHaveCount(0);
            const previewContent = second.getByRole('region', {name: 'Hide preview'});
            await expect(previewContent).toContainText(/"lost_job_timeout"\s*:\s*"45s"/);
            await expect(previewContent).toContainText(
                /"computations"\s*:\s*\{\s*"enrich"\s*:\s*\{\s*"partitioning"/,
            );
            await expect(previewContent).not.toContainText('30s');
            await expect(first).toContainText('1001');
            await expect(first).not.toContainText('max_rows_per_batch');
            await toggle.click();
            await expect(first.getByTestId('dynamic-spec-patch-diff')).toHaveCount(0);
            const diff = second.getByTestId('dynamic-spec-patch-diff');
            await expect(diff.locator('.line-delete').filter({hasText: '30s'})).toBeVisible();
            expect(reads).toEqual(['effective', 'base', 'patches', 'base']);
            await expect(diff.locator('.line-insert').first()).toBeVisible();
            await expect(diff.locator('.insert-sign, .delete-sign')).toHaveCount(0);
            await expect(diff.locator('.original [role="textbox"]')).toHaveAttribute(
                'tabindex',
                '-1',
            );
            await expect(diff.locator('.modified [role="textbox"]')).toHaveAttribute(
                'tabindex',
                '0',
            );
            await expect(diff).toContainText('45s');
            await expect(diff).toContainText('enable_united_stream_metrics');
            await expect(diff).toContainText('min_partition_count');
            await expect(diff).toContainText('max_partition_count');
            await expect(diff).not.toContainText('batch_duration');
            await expect(second.getByRole('link', {name: 'YTFRONT-6091'})).toBeVisible();
            const preview = second.getByRole('button', {name: /^(Show|Hide) preview$/});
            await expect(preview).toHaveAttribute('aria-expanded', 'true');
            await preview.press('Enter');
            await expect(previewContent).toBeHidden();
            await expect(diff.locator('.line-delete').filter({hasText: '30s'})).toBeVisible();
            await expect(first).toContainText('batch_duration');
            await expectScreenshot({themes: [theme]});
            await second.getByRole('button', {name: 'Show preview', exact: true}).click();
            await expect(previewContent).toContainText('lost_job_timeout');
            await expect(toggle).toHaveAccessibleName('Hide diff');
            await toggle.press('Enter');
            await expect(diff).toHaveCount(0);
            await expect(second).toContainText('45s');
        });
    });
}

for (const theme of ['light', 'dark'] as const) {
    test(`PipelineDynamicSpec: specification spacing ${theme}`, async ({
        mount,
        page,
        router,
        expectScreenshot,
    }) => {
        await router.use(dynamicSpecHandler());
        await mount(<PipelineDynamicSpecStories.WithTabs />, {width: 1200});
        await page.getByRole('link', {name: 'Dynamic spec', exact: true}).click();
        const mainTabs = page.locator('.yt-flow__tabs');
        const views = page.getByRole('radiogroup');
        const toolbarButton = page.getByTestId('qa:structuredyson:expand-all');
        for (const view of ['Effective', 'Base', 'Effective']) {
            await page.getByRole('radio', {name: view, exact: true}).click();
            await expect(toolbarButton).toBeVisible();
            await expect
                .poll(async () => {
                    const tabsBox = await mainTabs.boundingBox();
                    const viewsBox = await views.boundingBox();
                    const toolbarBox = await toolbarButton.boundingBox();
                    return tabsBox && viewsBox && toolbarBox
                        ? {
                              belowTabs: Math.round(viewsBox.y - tabsBox.y - tabsBox.height),
                              aboveToolbar: Math.round(toolbarBox.y - viewsBox.y - viewsBox.height),
                          }
                        : undefined;
                })
                .toEqual({belowTabs: 20, aboveToolbar: 20});
        }
        await expectScreenshot({themes: [theme]});
    });
}

for (const theme of ['light', 'dark'] as const) {
    test(`PipelineDynamicSpec: full-width table and complete large patch ${theme}`, async ({
        mount,
        page,
        expectScreenshot,
        router,
    }) => {
        test.slow();
        await router.use(dynamicSpecHandler(largePatchSnapshot));
        await page.setViewportSize({width: 1280, height: 1100});
        await mount(
            <ThemeProvider theme={theme}>
                <PipelineDynamicSpecStories.LargePatch />
            </ThemeProvider>,
        );
        await page.getByRole('radio', {name: 'Patches', exact: true}).click();
        const table = page.getByRole('table');
        await page
            .getByRole('button', {name: /^(Show|Hide) diff$/})
            .first()
            .click();
        const diff = page.getByTestId('dynamic-spec-patch-diff');
        await expect(diff.locator('.line-insert').first()).toBeVisible();
        await expect(diff).toContainText('option_23');
        const header = table.getByRole('row').first();
        const patchHeader = header.getByRole('cell', {name: 'Patch', exact: true});
        const commentHeader = header.getByRole('cell', {name: 'Comment', exact: true});
        const cellWidth = (cell: Element) => cell.getBoundingClientRect().width;
        expect(await commentHeader.evaluate(cellWidth)).toBe(200);
        const initialPatchWidth = await patchHeader.evaluate(cellWidth);
        await page.setViewportSize({width: 1800, height: 1100});
        await expect.poll(() => patchHeader.evaluate(cellWidth)).toBeGreaterThan(initialPatchWidth);
        expect(await commentHeader.evaluate(cellWidth)).toBe(200);
        const dimensions = await table.evaluate((element) => ({
            width: element.getBoundingClientRect().width,
            availableWidth: element.parentElement?.getBoundingClientRect().width ?? 0,
        }));
        expect(Math.abs(dimensions.width - dimensions.availableWidth)).toBeLessThanOrEqual(1);
        await expect(async () => {
            const content = await diff.evaluate((element) => ({
                height: element.clientHeight,
                scrollHeight: element.scrollHeight,
                width: element.clientWidth,
                scrollWidth: element.scrollWidth,
            }));
            expect(content.height).toBeGreaterThan(300);
            expect(content.scrollHeight).toBeLessThanOrEqual(content.height + 1);
            expect(content.scrollWidth).toBeLessThanOrEqual(content.width + 1);
        }).toPass({timeout: 5000});
        const preview = table.locator('.yt-flow-dynamic-spec__preview pre').first();
        const scrollDistance = await preview.evaluate((element) => {
            element.scrollLeft = element.scrollWidth;
            const distance = element.scrollLeft;
            element.scrollLeft = 0;
            return distance;
        });
        expect(scrollDistance).toBeGreaterThan(0);
        await expect(
            diff.locator('.modified .view-line').filter({hasText: 'long_value_'.repeat(30)}),
        ).toHaveCount(1);
        const horizontalSlider = diff.locator('.editor.modified .scrollbar.horizontal .slider');
        await expect(horizontalSlider).toBeVisible();
        await expectScreenshot({
            themes: [theme],
            style: '.monaco-diff-editor .scrollbar.horizontal { visibility: hidden; }',
        });
        await page.setViewportSize({width: 900, height: 900});
        expect(await commentHeader.evaluate(cellWidth)).toBe(200);
        await expect
            .poll(() => diff.evaluate((element) => element.clientWidth))
            .toBeGreaterThan(180);
    });
}

test('PipelineDynamicSpec: old controller keeps legacy view', async ({mount, page, router}) => {
    await router.use(unsupportedHandler, legacyHandler);
    await mount(<PipelineDynamicSpecStories.Unsupported />);
    await expect(page.getByRole('button', {name: 'Edit dynamic specification'})).toBeVisible();
    await expect(page.getByRole('radio')).toHaveCount(0);
    await expect(page.getByText('1002', {exact: true})).toBeVisible();
});

for (const theme of ['light', 'dark'] as const) {
    test(`PipelineDynamicSpec: root Edit creates one minimal patch ${theme}`, async ({
        mount,
        page,
        router,
        expectScreenshot,
    }) => {
        test.slow();
        const calls: Array<{command: string; body: unknown}> = [];
        await router.use(
            http.put('*/api/v4/flow_execute', async ({request}) => {
                if (requestParameters(request).flow_command !== 'patch-pipeline-dynamic-spec')
                    return;
                calls.push({command: 'patch', body: await request.json()});
                return Response.json({version: snapshot.version});
            }),
            dynamicSpecHandler(optionalFieldSnapshot),
            http.put('*/api/v4/set_pipeline_dynamic_spec', () => {
                calls.push({command: 'set', body: {}});
                return Response.json({});
            }),
        );
        await mount(<PipelineDynamicSpecStories.OptionalField />);
        await page.getByRole('button', {name: 'Edit dynamic specification'}).click();
        const dialog = page.getByRole('dialog');
        await expect(dialog.getByRole('textbox', {name: 'Editor content'})).toBeAttached();
        await expect(dialog.getByText('"computations"', {exact: true})).toBeVisible();
        await dialog.getByRole('button', {name: 'Show preview', exact: true}).click();
        await expect(dialog).toContainText('1002');
        await expect(dialog).not.toContainText('1000');
        const comment =
            'Two runtime changes\n[YTFRONT-6091](https://st.yandex-team.ru/YTFRONT-6091)';
        await dialog.getByRole('textbox', {name: 'Comment'}).fill(comment);
        await expect(dialog.getByRole('button', {name: 'Confirm', exact: true})).toBeDisabled();
        await replaceEditorContent(
            page,
            JSON.stringify({
                computations: {noop: {batch_duration: 1003, max_rows_per_batch: 2000}},
                controller: {limit: 5, stable: 8},
            }),
        );
        await expect(dialog).toContainText('1003');
        await dialog.getByRole('textbox', {name: 'Comment'}).focus();
        await dialog.getByRole('code').hover();
        await expectScreenshot({themes: [theme], component: dialog});
        await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
        await expect.poll(() => calls.length).toBe(1);
        expect(calls[0]).toEqual({
            command: 'patch',
            body: {
                set_changes: [
                    {path: '/computations/noop/batch_duration', value: 1003},
                    {path: '/computations/noop/max_keys_per_batch', value: null},
                    {path: '/controller/limit', value: 5},
                ],
                comment,
                expected_version: snapshot.version,
            },
        });
        await expect(dialog).toHaveCount(0);
        await expect(page.getByRole('radio', {name: 'Effective', exact: true})).toBeChecked();
    });
}

test('PipelineDynamicSpec: old Controller still saves base through Set', async ({
    mount,
    page,
    router,
}) => {
    const calls: unknown[] = [];
    await router.use(
        unsupportedHandler,
        http.get('*/api/v4/get_pipeline_dynamic_spec', () =>
            Response.json({version: 42, spec: snapshot.base_spec}),
        ),
        http.put('*/api/v4/set_pipeline_dynamic_spec', async ({request}) => {
            calls.push({parameters: requestParameters(request), body: await request.json()});
            return Response.json({});
        }),
    );
    await mount(<PipelineDynamicSpecStories.Unsupported />);
    await page.getByRole('button', {name: 'Edit dynamic specification'}).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('textbox', {name: 'Comment'})).toHaveCount(0);
    const edited = {computations: {noop: {batch_duration: 1003, max_rows_per_batch: 1000}}};
    await replaceEditorContent(page, JSON.stringify(edited));
    await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
    await expect.poll(() => calls.length).toBe(1);
    expect(calls[0]).toMatchObject({parameters: {expected_version: 42}, body: edited});
});

test('PipelineDynamicSpec: failed fresh read does not open a stale editor', async ({
    mount,
    page,
    router,
}) => {
    let reads = 0;
    await router.use(
        http.put('*/api/v4/flow_execute', async ({request}) => {
            if (
                requestParameters(request).flow_command === 'get-pipeline-dynamic-spec' &&
                ((await request.clone().json()) as {view: string}).view === 'effective' &&
                ++reads > 1
            ) {
                return Response.json(
                    {code: 1, message: 'Cannot read specification'},
                    {status: 500},
                );
            }
            return;
        }),
        dynamicSpecHandler(),
    );
    await mount(<PipelineDynamicSpecStories.Patches />);
    await page.getByRole('button', {name: 'Edit dynamic specification'}).click();
    await expect(page.getByText('Cannot read specification').first()).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('PipelineDynamicSpec: Cancel and Reset require confirmation', async ({
    mount,
    page,
    router,
}) => {
    test.slow();
    const calls: Array<{command: string; body: unknown}> = [];
    await router.use(
        http.put('*/api/v4/flow_execute', async ({request}) => {
            const command = requestParameters(request).flow_command;
            if (
                !['cancel-pipeline-dynamic-spec-patch', 'reset-pipeline-dynamic-spec'].includes(
                    command,
                )
            )
                return;
            calls.push({command, body: await request.json()});
            return Response.json({version: snapshot.version});
        }),
        dynamicSpecHandler(),
    );
    await mount(<PipelineDynamicSpecStories.Patches />);
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    await page.getByRole('button', {name: `Remove ${PATCH_ID}`, exact: true}).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(calls).toHaveLength(0);
    await page.getByRole('button', {name: 'Keep patch', exact: true}).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(calls).toHaveLength(0);
    await page.getByRole('button', {name: `Remove ${PATCH_ID}`, exact: true}).click();
    await page.getByRole('dialog').getByRole('button', {name: 'Remove patch', exact: true}).click();
    await expect.poll(() => calls.length).toBe(1);
    expect(calls[0]).toEqual({
        command: 'cancel-pipeline-dynamic-spec-patch',
        body: {patch: {$type: 'int64', $value: PATCH_ID}, expected_version: snapshot.version},
    });
    const reset = page.getByRole('button', {name: 'Remove all patches', exact: true});
    await reset.click();
    await expect(page.getByRole('button', {name: 'Keep patches', exact: true})).toBeVisible();
    expect(calls).toHaveLength(1);
    await page.getByRole('button', {name: 'Keep patches', exact: true}).click();
    expect(calls).toHaveLength(1);
    await reset.click();
    await page
        .getByRole('dialog')
        .getByRole('button', {name: 'Remove all patches', exact: true})
        .click();
    await expect.poll(() => calls.length).toBe(2);
    expect(calls[1]).toEqual({
        command: 'reset-pipeline-dynamic-spec',
        body: {expected_version: snapshot.version},
    });
});

test('PipelineDynamicSpec: Cancel keeps its dialog and original version on failure', async ({
    mount,
    page,
    router,
}) => {
    const calls: unknown[] = [];
    await router.use(
        http.put('*/api/v4/flow_execute', async ({request}) => {
            if (requestParameters(request).flow_command !== 'cancel-pipeline-dynamic-spec-patch')
                return;
            calls.push(await request.json());
            return Response.json(
                {code: 1, message: 'Dynamic spec version mismatch'},
                {status: 500},
            );
        }),
        dynamicSpecHandler(),
    );
    await mount(<PipelineDynamicSpecStories.Patches />);
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    await page.getByRole('button', {name: `Remove ${PATCH_ID}`, exact: true}).click();
    await page.evaluate(() => {
        (
            window as typeof window & {store: {dispatch: (action: unknown) => unknown}}
        ).store.dispatch({
            type: 'flow.dynamicSpec/onSuccess',
            payload: {
                data: {version: {$type: 'int64', $value: '1923307469208162015'}, patches: []},
                supported_features: ['dynamic_spec_patches'],
            },
        });
    });
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', {name: 'Remove patch', exact: true}).click();
    await expect(dialog).toBeVisible();
    await expect(
        dialog.getByText('Dynamic spec version mismatch', {exact: false}).first(),
    ).toBeVisible();
    expect(calls).toEqual([
        {
            patch: snapshot.patches[0].patch_id,
            expected_version: snapshot.version,
        },
    ]);
    const errors = page.getByText('Dynamic spec version mismatch', {exact: true});
    expect(await errors.count()).toBeGreaterThan(0);
    expect(await dialog.getByText('Dynamic spec version mismatch', {exact: true}).count()).toBe(
        await errors.count(),
    );
    await dialog.getByRole('button', {name: 'Keep patch', exact: true}).click();
    await expect(dialog).toHaveCount(0);
});

test('PipelineDynamicSpec: Reset keeps its dialog and original version on failure', async ({
    mount,
    page,
    router,
}) => {
    const calls: unknown[] = [];
    await router.use(
        http.put('*/api/v4/flow_execute', async ({request}) => {
            if (requestParameters(request).flow_command !== 'reset-pipeline-dynamic-spec') return;
            calls.push(await request.json());
            return Response.json(
                {code: 1, message: 'Dynamic spec version mismatch'},
                {status: 500},
            );
        }),
        dynamicSpecHandler(),
    );
    await mount(<PipelineDynamicSpecStories.Patches />);
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    await page.getByRole('button', {name: 'Remove all patches', exact: true}).click();
    await page.evaluate(() => {
        (
            window as typeof window & {store: {dispatch: (action: unknown) => unknown}}
        ).store.dispatch({
            type: 'flow.dynamicSpec/onSuccess',
            payload: {
                data: {version: {$type: 'int64', $value: '1923307469208162015'}, patches: []},
                supported_features: ['dynamic_spec_patches'],
            },
        });
    });
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', {name: 'Remove all patches', exact: true}).click();
    await expect(dialog).toBeVisible();
    await expect(
        dialog.getByText('Dynamic spec version mismatch', {exact: false}).first(),
    ).toBeVisible();
    expect(calls).toEqual([
        {
            expected_version: snapshot.version,
        },
    ]);
    const errors = page.getByText('Dynamic spec version mismatch', {exact: true});
    expect(await errors.count()).toBeGreaterThan(0);
    expect(await dialog.getByText('Dynamic spec version mismatch', {exact: true}).count()).toBe(
        await errors.count(),
    );
    await dialog.getByRole('button', {name: 'Keep patches', exact: true}).click();
    await expect(dialog).toHaveCount(0);
});

// Keep the table behind the rounded dialog corners out of dialog-only snapshots.
const patchDialogScreenshotStyle = '.yt-flow-dynamic-spec__patches-table { opacity: 0; }';

for (const theme of ['light', 'dark'] as const) {
    test(`PipelineDynamicSpec: Cancel confirmation ${theme}`, async ({
        mount,
        page,
        router,
        expectScreenshot,
    }) => {
        await router.use(dynamicSpecHandler());
        await mount(<PipelineDynamicSpecStories.Patches />);
        await page.getByRole('radio', {name: 'Patches', exact: true}).click();
        await page.getByRole('button', {name: `Remove ${PATCH_ID}`, exact: true}).click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await expect(
            page.getByRole('dialog').getByRole('button', {name: 'Remove patch', exact: true}),
        ).toBeEnabled();
        await expectScreenshot({
            themes: [theme],
            component: page.getByRole('dialog'),
            style: patchDialogScreenshotStyle,
        });
    });

    test(`PipelineDynamicSpec: Reset confirmation ${theme}`, async ({
        mount,
        page,
        router,
        expectScreenshot,
    }) => {
        await router.use(dynamicSpecHandler());
        await mount(<PipelineDynamicSpecStories.Patches />);
        await page.getByRole('radio', {name: 'Patches', exact: true}).click();
        await page.getByRole('button', {name: 'Remove all patches', exact: true}).click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await expectScreenshot({
            themes: [theme],
            component: page.getByRole('dialog'),
            style: patchDialogScreenshotStyle,
        });
    });
}

for (const theme of ['light', 'dark'] as const) {
    test(`PipelineDynamicSpec: Update edits grouped JSON and comment ${theme}`, async ({
        mount,
        page,
        router,
        expectScreenshot,
    }) => {
        test.slow();
        await router.use(dynamicSpecHandler());
        await mount(<PipelineDynamicSpecStories.Patches />);
        // The application also supplies the selected theme to Monaco through Redux.
        await page.evaluate((selectedTheme) => {
            (
                window as typeof window & {store: {dispatch: (action: unknown) => unknown}}
            ).store.dispatch({type: 'GLOBAL_SET_THEME', data: selectedTheme});
        }, theme);
        await page.getByRole('radio', {name: 'Patches', exact: true}).click();
        await page.getByRole('button', {name: `Update ${PATCH_ID}`, exact: true}).click();
        const dialog = page.getByRole('dialog');
        await expect(dialog.getByRole('textbox', {name: 'Editor content'})).toBeAttached();
        await expect(dialog.getByText('"computations"', {exact: true}).first()).toBeVisible();
        await dialog.getByRole('button', {name: 'Show preview', exact: true}).click();
        await expect(dialog).toContainText('computations');
        await expect(dialog).toContainText('1001');
        await expect(dialog).not.toContainText('max_rows_per_batch');
        await dialog.getByRole('textbox', {name: 'Comment'}).fill('Updated reason');
        await dialog.locator('.monaco-editor').hover();
        await expectScreenshot({
            themes: [theme],
            component: dialog,
            style: patchDialogScreenshotStyle,
        });
    });
}

test('PipelineDynamicSpec: Update sends a comment-only change', async ({mount, page, router}) => {
    await router.use(dynamicSpecHandler());
    await mount(<PipelineDynamicSpecStories.Patches />);
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    await page.getByRole('button', {name: `Update ${PATCH_ID}`, exact: true}).click();
    const dialog = page.getByRole('dialog');
    const comment = 'Updated reason\n[YTFRONT-6091](https://st.yandex-team.ru/YTFRONT-6091)';
    await dialog.getByRole('textbox', {name: 'Comment'}).fill(comment);
    const request = page.waitForRequest(
        (candidate) =>
            candidate.url().endsWith('/api/v4/flow_execute') &&
            candidate.postDataJSON()?.comment === comment,
    );
    await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
    expect((await request).postDataJSON()).toEqual({
        patch: snapshot.patches[0].patch_id,
        expected_version: snapshot.version,
        comment,
    });
    await expect(dialog).toHaveCount(0);
});

test('PipelineDynamicSpec: Update preserves a removal when editing another field', async ({
    mount,
    page,
    router,
}) => {
    const patch = snapshot.patches[1];
    const calls: unknown[] = [];
    await router.use(
        http.put('*/api/v4/flow_execute', async ({request}) => {
            if (requestParameters(request).flow_command !== 'patch-pipeline-dynamic-spec') return;
            calls.push(await request.json());
            return Response.json({version: snapshot.version});
        }),
        dynamicSpecHandler({
            ...snapshot,
            patches: [
                {
                    ...patch,
                    changes: [
                        ...patch.changes,
                        {path: '/computations/noop/max_keys_per_batch', value: null},
                    ],
                },
            ],
        }),
    );
    await mount(<PipelineDynamicSpecStories.Patches />);
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    await page.getByRole('button', {name: `Update ${VERSION}`, exact: true}).click();
    const dialog = page.getByRole('dialog');
    await replaceEditorContent(
        page,
        JSON.stringify({
            computations: {
                noop: {batch_duration: 1003, max_rows_per_batch: 2000, max_keys_per_batch: null},
            },
        }),
    );
    await dialog.getByRole('textbox', {name: 'Comment'}).fill('Value reason');
    await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
    await expect.poll(() => calls.length).toBe(1);
    expect(calls[0]).toEqual({
        patch: patch.patch_id,
        expected_version: snapshot.version,
        comment: 'Value reason',
        set_changes: [
            {path: '/computations/noop/batch_duration', value: 1003},
            {path: '/computations/noop/max_rows_per_batch', value: 2000},
            {path: '/computations/noop/max_keys_per_batch', value: null},
        ],
    });
});

test('PipelineDynamicSpec: Update keeps its captured patch and version after conflict', async ({
    mount,
    page,
    router,
}) => {
    const calls: unknown[] = [];
    await router.use(
        http.put('*/api/v4/flow_execute', async ({request}) => {
            if (requestParameters(request).flow_command !== 'patch-pipeline-dynamic-spec') return;
            calls.push(await request.json());
            return Response.json(
                {code: 1, message: 'Dynamic spec version mismatch'},
                {status: 500},
            );
        }),
        dynamicSpecHandler(),
    );
    await mount(<PipelineDynamicSpecStories.Patches />);
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    await page.getByRole('button', {name: `Update ${PATCH_ID}`, exact: true}).click();
    await page.evaluate(() => {
        (
            window as typeof window & {store: {dispatch: (action: unknown) => unknown}}
        ).store.dispatch({
            type: 'flow.dynamicSpec/onSuccess',
            payload: {
                data: {version: {$type: 'int64', $value: '1923307469208162015'}, patches: []},
                supported_features: ['dynamic_spec_patches'],
            },
        });
    });
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('textbox', {name: 'Comment'}).fill('Updated reason');
    await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
    await expect(dialog.getByText('Dynamic spec version mismatch').first()).toBeVisible();
    expect(calls).toEqual([
        {
            patch: snapshot.patches[0].patch_id,
            expected_version: snapshot.version,
            comment: 'Updated reason',
        },
    ]);
    await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
    await expect(dialog).toHaveCount(0);
});

for (const createPatch of [true, false]) {
    test(`PipelineDynamicSpec: open draft keeps mode when feature becomes ${!createPatch}`, async ({
        mount,
        page,
        router,
    }) => {
        let supported = createPatch;
        const calls: Array<{command: string; parameters?: unknown; body: unknown}> = [];
        await router.use(
            http.put('*/api/v4/flow_execute', async ({request}) => {
                const command = requestParameters(request).flow_command;
                if (command === 'get-supported-features')
                    return Response.json(supported ? ['dynamic_spec_patches'] : []);
                if (command === 'patch-pipeline-dynamic-spec') {
                    calls.push({command: 'patch', body: await request.json()});
                    return Response.json({version: 43});
                }
                if (command === 'get-pipeline-dynamic-spec')
                    return Response.json({version: 42, spec: snapshot.effective_spec});
                return undefined;
            }),
            dynamicSpecHandler(),
            http.put('*/api/v4/set_pipeline_dynamic_spec', async ({request}) => {
                calls.push({
                    command: 'set',
                    parameters: requestParameters(request),
                    body: await request.json(),
                });
                return Response.json({});
            }),
            http.get('*/api/v4/get_pipeline_dynamic_spec', () =>
                Response.json({version: 42, spec: snapshot.effective_spec}),
            ),
        );
        await mount(
            createPatch ? (
                <PipelineDynamicSpecStories.Patches />
            ) : (
                <PipelineDynamicSpecStories.NoPatchFeature />
            ),
        );
        await page.getByRole('button', {name: 'Edit dynamic specification'}).click();
        const dialog = page.getByRole('dialog');
        await replaceEditorContent(
            page,
            '{"computations":{"noop":{"batch_duration":1003,"max_rows_per_batch":2000}}}',
        );
        if (createPatch) await dialog.getByRole('textbox', {name: 'Comment'}).fill('Frozen reason');
        supported = !createPatch;
        await page.evaluate((feature) => {
            (
                window as typeof window & {store: {dispatch: (action: unknown) => unknown}}
            ).store.dispatch({
                type: 'flow.dynamicSpec/onSuccess',
                payload: {
                    supported_features: feature ? ['dynamic_spec_patches'] : [],
                    data: {
                        version: 43,
                        spec: {
                            computations: {noop: {batch_duration: 1004, max_rows_per_batch: 2000}},
                        },
                    },
                },
            });
        }, supported);
        await expect(dialog).toBeVisible();
        await expect(dialog.getByRole('textbox', {name: 'Comment'})).toHaveCount(
            createPatch ? 1 : 0,
        );
        await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
        await expect.poll(() => calls.length).toBe(1);
        expect(calls[0]).toMatchObject(
            createPatch
                ? {
                      command: 'patch',
                      body: {
                          expected_version: {$type: 'int64', $value: '42'},
                          comment: 'Frozen reason',
                          set_changes: [{path: '/computations/noop/batch_duration', value: 1003}],
                      },
                  }
                : {
                      command: 'set',
                      parameters: {expected_version: 42},
                      body: {
                          computations: {noop: {batch_duration: 1003, max_rows_per_batch: 2000}},
                      },
                  },
        );
        await expect(dialog).toHaveCount(0);
    });
}

test('PipelineDynamicSpec: create conflict keeps the draft without fallback Set', async ({
    mount,
    page,
    router,
}) => {
    const calls: string[] = [];
    await router.use(
        http.put('*/api/v4/flow_execute', async ({request}) => {
            if (requestParameters(request).flow_command !== 'patch-pipeline-dynamic-spec') return;
            calls.push('patch');
            return Response.json(
                {code: 1, message: 'Dynamic spec version mismatch'},
                {status: 500},
            );
        }),
        dynamicSpecHandler(),
        http.put('*/api/v4/set_pipeline_dynamic_spec', () => {
            calls.push('set');
            return Response.json({});
        }),
    );
    await mount(<PipelineDynamicSpecStories.Patches />);
    await page.getByRole('button', {name: 'Edit dynamic specification'}).click();
    const dialog = page.getByRole('dialog');
    await replaceEditorContent(
        page,
        '{"computations":{"noop":{"batch_duration":1003,"max_rows_per_batch":2000}}}',
    );
    await dialog.getByRole('textbox', {name: 'Comment'}).fill('Keep this draft');
    await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
    await expect(dialog.getByText('Dynamic spec version mismatch').first()).toBeVisible();
    await expect(dialog.getByRole('textbox', {name: 'Comment'})).toHaveValue('Keep this draft');
    expect(calls).toEqual(['patch']);
});

for (const [field, draft, closingBraces] of [
    ['max_keys_per_batch', '{"computations":{"noop":{}}}', 3],
    ['desired_partition_count', '{"computations":{"noop":{"parameters":{}}}}', 4],
] as const) {
    test(`PipelineDynamicSpec: completes absent ${field} in a nested computation`, async ({
        mount,
        page,
        router,
    }) => {
        await router.use(dynamicSpecHandler());
        await mount(<PipelineDynamicSpecStories.Patches />);
        await page.getByRole('button', {name: 'Edit dynamic specification'}).click();
        await replaceEditorContent(page, draft);
        for (let i = 0; i < closingBraces; i++) await page.keyboard.press('ArrowLeft');
        await page.keyboard.press('Control+Space');
        await expect(page.locator('.suggest-widget').getByText(field, {exact: true})).toBeVisible();
    });
}

test('PipelineDynamicSpec: existing patch editor completes absent user parameters', async ({
    mount,
    page,
    router,
}) => {
    await router.use(dynamicSpecHandler());
    await mount(<PipelineDynamicSpecStories.Patches />);
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    await page.getByRole('button', {name: `Update ${PATCH_ID}`, exact: true}).click();
    await replaceEditorContent(page, '{"computations":{"noop":{"parameters":{}}}}');
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Control+Space');
    await expect(
        page.locator('.suggest-widget').getByText('desired_partition_count', {exact: true}),
    ).toBeVisible();
});

for (const [scenario, features, reads] of [
    ['an older controller', ['dynamic_spec_patches'], []],
    [
        'an unavailable schema',
        ['dynamic_spec_patches', 'dynamic_spec_schema'],
        ['get-pipeline-dynamic-spec-schema'],
    ],
] as const) {
    test(`PipelineDynamicSpec: ${scenario} allows editing values but blocks deleted keys`, async ({
        mount,
        page,
        router,
    }) => {
        test.slow();
        const commands: string[] = [];
        await router.use(
            http.put('*/api/v4/flow_execute', async ({request}) => {
                const command = requestParameters(request).flow_command;
                if (command === 'get-pipeline-dynamic-spec-schema') {
                    commands.push(command);
                    return Response.json({code: 1, message: 'Unavailable'}, {status: 503});
                }
                if (command === 'patch-pipeline-dynamic-spec') {
                    commands.push(command);
                    return Response.json({version: snapshot.version});
                }
                return;
            }),
            dynamicSpecHandler(optionalFieldSnapshot, [...features]),
        );
        await mount(<PipelineDynamicSpecStories.OptionalField />);
        await page.getByRole('button', {name: 'Edit dynamic specification'}).click();
        const dialog = page.getByRole('dialog');
        await replaceEditorContent(
            page,
            JSON.stringify({
                computations: {noop: {batch_duration: 1002, max_rows_per_batch: 2000}},
                controller: {limit: 4, stable: 8},
            }),
        );
        await dialog.getByRole('textbox', {name: 'Comment'}).fill('Remove the limit');
        await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
        await expect(
            dialog
                .getByText('The editor needs the dynamic specification schema to reset a field.', {
                    exact: false,
                })
                .first(),
        ).toBeVisible();
        expect(commands).toEqual(reads);
        await replaceEditorContent(
            page,
            JSON.stringify({
                ...optionalFieldSnapshot.effective_spec,
                controller: {limit: 6, stable: 8},
            }),
        );
        await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
        await expect.poll(() => commands).toEqual([...reads, 'patch-pipeline-dynamic-spec']);
    });
}

for (const [name, edited, error] of [
    ['non-map specification', [], 'The dynamic specification must be a map'],
    [
        'non-removable field',
        {computations: {noop: {batch_duration: 1002}}},
        'max_rows_per_batch cannot be removed',
    ],
    [
        'lifecycle change',
        {
            computations: {noop: {batch_duration: 1002, max_rows_per_batch: 2000}},
            target_state: 'paused',
        },
        'Use pipeline lifecycle controls',
    ],
] as const) {
    test(`PipelineDynamicSpec: root Edit rejects ${name} before sending changes`, async ({
        mount,
        page,
        router,
    }) => {
        const calls: unknown[] = [];
        await router.use(
            http.put('*/api/v4/flow_execute', async ({request}) => {
                if (requestParameters(request).flow_command !== 'patch-pipeline-dynamic-spec')
                    return;
                calls.push(await request.json());
                return Response.json({});
            }),
            dynamicSpecHandler(),
        );
        await mount(<PipelineDynamicSpecStories.Patches />);
        await page.getByRole('button', {name: 'Edit dynamic specification'}).click();
        const dialog = page.getByRole('dialog');
        await replaceEditorContent(page, JSON.stringify(edited));
        await dialog.getByRole('textbox', {name: 'Comment'}).fill('Rejected edit');
        await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
        await expect(dialog.getByText(error, {exact: false}).first()).toBeVisible();
        expect(calls).toHaveLength(0);
    });
}

test('PipelineDynamicSpec: discovery failure does not enable legacy editing', async ({
    mount,
    page,
    router,
}) => {
    const legacyReads: unknown[] = [];
    await router.use(
        http.put('*/api/v4/flow_execute', () =>
            Response.json({code: 1, message: 'Access denied'}, {status: 500}),
        ),
        http.get('*/api/v4/get_pipeline_dynamic_spec', () => {
            legacyReads.push('read');
            return Response.json({version: 42, spec: {}});
        }),
    );
    await mount(<PipelineDynamicSpecStories.Patches />);
    await expect(page.getByText('Access denied').first()).toBeVisible();
    await expect(page.getByRole('button', {name: 'Edit dynamic specification'})).toBeDisabled();
    expect(legacyReads).toHaveLength(0);
});

for (const theme of ['light', 'dark'] as const) {
    test(`PipelineDynamicSpec: Zero diff patches ${theme}`, async ({
        mount,
        page,
        router,
        expectScreenshot,
    }) => {
        await router.use(dynamicSpecHandler(zeroDiffSnapshot));
        await page.emulateMedia({colorScheme: theme});
        await mount(
            <ThemeProvider theme={theme}>
                <PipelineDynamicSpecStories.ZeroDiff />
            </ThemeProvider>,
            {width: 1240},
        );
        await page.getByRole('radio', {name: 'Patches', exact: true}).click();
        await page.evaluate((selectedTheme) => {
            document.body.classList.remove('theme-light', 'theme-dark');
            document.body.classList.add(`theme-${selectedTheme}`);
        }, theme);
        const warning = page.getByText(
            "Zero-diff patch. It doesn't change the base specification.",
            {
                exact: true,
            },
        );
        await expect(warning).toHaveCount(1);
        await expect(warning).toHaveCSS('font-weight', '400');
        await expect(warning.getByText('Zero-diff patch', {exact: true})).toHaveCSS(
            'font-weight',
            '700',
        );
        const patch = page.getByRole('row').filter({has: warning});
        await expect(patch).toContainText(PATCH_ID);
        await expect(patch).toContainText('batch_duration');
        await patch.getByRole('button', {name: 'Hide preview'}).click();
        await expect(patch).not.toContainText('batch_duration');
        await expect(warning).toBeVisible();
        await patch.getByRole('button', {name: 'Show preview'}).click();
        await expect(patch).toContainText('batch_duration');
        const diffToggle = page.getByRole('button', {name: /^(Show|Hide) diff$/});
        await expect(patch.locator(diffToggle)).toHaveCount(0);
        await expect(diffToggle).toHaveCount(3);
        const patchRows = page.getByRole('row').filter({
            has: page.getByRole('button', {name: /^Remove /}),
        });
        await expect(patchRows).toHaveCount(4);
        const regularRow = page.getByRole('row').filter({hasText: VERSION});
        await expect(regularRow).toContainText('max_rows_per_batch');
        await expect(page.getByTestId('dynamic-spec-patch-diff')).toHaveCount(0);
        const rowBackground = await regularRow
            .getByRole('cell')
            .first()
            .evaluate((cell) => getComputedStyle(cell).backgroundColor);
        for (const row of await patchRows.all()) {
            const cells = row.getByRole('cell');
            await expect(cells).toHaveCount(7);
            for (const cell of await cells.all()) {
                await expect(cell).toHaveCSS('background-color', rowBackground);
            }
        }
        const warningColor = await warning.evaluate((element) => {
            const probe = document.createElement('span');
            probe.style.color = 'var(--warning-text)';
            element.append(probe);
            const color = getComputedStyle(probe).color;
            probe.remove();
            return color;
        });
        await expect(warning).toHaveCSS('color', warningColor);
        await expect(page.getByRole('button', {name: 'Delete patch', exact: true})).toHaveCount(0);
        await expect(
            page.getByRole('button', {name: `Remove ${PATCH_ID}`, exact: true}),
        ).toBeEnabled();
        await expect(
            page.getByRole('button', {name: 'Remove all patches', exact: true}),
        ).toBeEnabled();
        await expectScreenshot({themes: [theme]});
    });
}

test('PipelineDynamicSpec: preview cancellation and restore a removed patch', async ({
    mount,
    page,
    router,
}) => {
    const restored: unknown[] = [];
    await router.use(
        http.put('*/api/v4/flow_execute', async ({request}) => {
            if (requestParameters(request).flow_command !== 'restore-pipeline-dynamic-spec-patch')
                return;
            restored.push(await request.json());
            return Response.json({version: snapshot.version});
        }),
        dynamicSpecHandler(snapshot, ['dynamic_spec_patches', 'dynamic_spec_patch_history']),
    );
    await mount(<PipelineDynamicSpecStories.PatchHistory />);
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    await page.getByRole('button', {name: `Remove ${PATCH_ID}`, exact: true}).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('/batch_duration');
    await expect(dialog).toContainText('2000');
    await expect(dialog).toContainText('1000');
    await dialog.getByRole('button', {name: 'Keep patch'}).click();
    await page.getByRole('radio', {name: 'Removed patches', exact: true}).click();
    await page.getByRole('button', {name: 'Restore patch', exact: true}).click();
    await dialog.getByRole('button', {name: 'Restore patch', exact: true}).click();
    await expect
        .poll(() => restored)
        .toEqual([{patch: snapshot.patches.at(-1)?.patch_id, expected_version: snapshot.version}]);
});

test('PipelineDynamicSpec: filter patches by owner and age and open notification settings', async ({
    mount,
    page,
    router,
}) => {
    const patches = snapshot.patches.map((patch, index) => ({
        ...patch,
        owner: index === 0 ? 'maintainer' : 'oncall',
        issue: index === 0 ? 'EXAMPLE-101' : 'EXAMPLE-202',
        created_at: index === 0 ? '2000-01-01T00:00:00Z' : new Date().toISOString(),
    }));
    await router.use(
        http.put('*/api/v4/flow_execute', ({request}) => {
            if (requestParameters(request).flow_command !== 'get-pipeline-patch-notifications')
                return;
            return Response.json({version: snapshot.version, settings: {publish_changes: false}});
        }),
        dynamicSpecHandler({...snapshot, patches}, [
            'dynamic_spec_patches',
            'dynamic_spec_patch_ownership',
        ]),
    );
    await mount(<PipelineDynamicSpecStories.Patches />);
    await page.getByRole('radio', {name: 'Patches', exact: true}).click();
    await expect(page.getByText('EXAMPLE-101', {exact: true})).toBeVisible();
    await page.getByPlaceholder('Owner', {exact: true}).fill('oncall');
    await expect(page.getByText('EXAMPLE-101', {exact: true})).toHaveCount(0);
    await expect(page.getByText('EXAMPLE-202', {exact: true})).toBeVisible();
    await page.getByPlaceholder('Owner', {exact: true}).fill('');
    await page.getByPlaceholder('Minimum age in days').fill('10');
    await expect(page.getByText('EXAMPLE-202', {exact: true})).toHaveCount(0);
    await expect(page.getByText('EXAMPLE-101', {exact: true})).toBeVisible();
    await page.getByRole('button', {name: 'Patch notifications'}).click();
    await expect(page.getByRole('dialog')).toContainText('Reminder recipient');
});
