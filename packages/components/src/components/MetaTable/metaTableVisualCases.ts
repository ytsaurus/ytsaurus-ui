export type MetaTableStoryExampleKey =
    | 'basic'
    | 'withTitle'
    | 'customLabels'
    | 'grouped'
    | 'tooltipsAndHelp'
    | 'booleanValues'
    | 'hiddenRow'
    | 'rowGap'
    | 'withIcon'
    | 'legacyWithTitle'
    | 'legacyGrouped';

/** Stable order for Playwright screenshots (matches story `example` options). */
export const metaTableVisualCaseOrder: MetaTableStoryExampleKey[] = [
    'basic',
    'withTitle',
    'customLabels',
    'grouped',
    'tooltipsAndHelp',
    'booleanValues',
    'hiddenRow',
    'rowGap',
    'withIcon',
    'legacyWithTitle',
    'legacyGrouped',
];
