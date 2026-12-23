import {type QueryComparisonItem} from '@gravity-ui/querieskit/modules/QueryComparison';

import {type QueryItem} from '../../../../types/query-tracker/api';
import {getLanguageByEngine} from '../../QueryEditor/helpers/getLanguageByEngine';

type ComparisonData = Pick<QueryItem, 'engine' | 'settings' | 'query' | 'files'>;

function formatConfiguration({engine, settings = {}, files}: ComparisonData) {
    return JSON.stringify(
        {engine, settings, files: Object.fromEntries(files.map(({name, type}) => [name, type]))},
        (_, value) => {
            if (value === null || typeof value !== 'object' || Array.isArray(value)) {
                return value;
            }

            return Object.fromEntries(
                Object.keys(value)
                    .sort()
                    .map((key) => [key, value[key]]),
            );
        },
        2,
    );
}

export function prepareComparisonItems({
    baseline,
    competitor,
    titles,
}: {
    baseline: ComparisonData;
    competitor: ComparisonData;
    titles: {configuration: string; query: string};
}): QueryComparisonItem[] {
    const items: QueryComparisonItem[] = [
        {
            id: 'configuration',
            title: titles.configuration,
            language: 'json',
            original: formatConfiguration(baseline),
            modified: formatConfiguration(competitor),
        },
        {
            id: 'query',
            title: titles.query,
            language: getLanguageByEngine(competitor.engine),
            original: baseline.query,
            modified: competitor.query,
        },
    ];

    const original = new Map(baseline.files.map(({name, content}) => [name, content]));
    const modified = new Map(competitor.files.map(({name, content}) => [name, content]));
    const names = new Set([...original.keys(), ...modified.keys()]);

    for (const name of names) {
        items.push({
            id: `file:${name}`,
            title: name,
            original: original.get(name) ?? null,
            modified: modified.get(name) ?? null,
        });
    }

    return items;
}
