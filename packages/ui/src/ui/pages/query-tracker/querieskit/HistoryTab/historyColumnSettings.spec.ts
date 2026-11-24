import {getHistoryVisibleFields, mergeHistoryColumnSettings} from './historyColumnSettings';

const defaultColumns = [
    {name: 'Type', checked: true},
    {name: 'Duration', checked: true},
    {name: 'Started', checked: true},
    {name: 'ACO', checked: true},
];

const legacyColumns = [
    {name: 'Type', checked: true},
    {name: 'Duration', checked: false},
    {name: 'Started', checked: false},
    {name: 'ACO', checked: true},
];

describe('history column settings', () => {
    it('uses legacy defaults and shows new fields when no settings have been saved', () => {
        expect(getHistoryVisibleFields(undefined, defaultColumns)).toEqual([
            'engine',
            'duration',
            'startTime',
            'mode',
            'isPrivate',
        ]);
        expect(
            mergeHistoryColumnSettings(undefined, defaultColumns, [
                'duration',
                'startTime',
                'mode',
                'isPrivate',
            ]),
        ).toEqual(['ACO', 'Duration', 'Started', 'Mode', 'Sharing']);
    });

    it('preserves an explicitly empty legacy selection rather than restoring defaults', () => {
        const emptyColumns = defaultColumns.map((column) => ({...column, checked: false}));
        expect(getHistoryVisibleFields([], emptyColumns)).toEqual(['mode', 'isPrivate']);
        expect(mergeHistoryColumnSettings([], emptyColumns, ['isPrivate'])).toEqual([
            'Sharing',
            'Mode:hidden',
        ]);
    });

    it('shows newly introduced fields without changing the saved legacy selection', () => {
        expect(getHistoryVisibleFields(['Type', 'ACO'], legacyColumns)).toEqual([
            'engine',
            'mode',
            'isPrivate',
        ]);
    });

    it('preserves legacy and unknown columns while hidden fields survive a settings round trip', () => {
        const stored = ['Type', 'ACO', 'FutureColumn'];
        const hidden = mergeHistoryColumnSettings(stored, legacyColumns, ['engine']);
        expect(hidden).toEqual(['ACO', 'FutureColumn', 'Type', 'Mode:hidden', 'Sharing:hidden']);
        expect(getHistoryVisibleFields(hidden, legacyColumns)).toEqual(['engine']);
        expect(stored).toEqual(['Type', 'ACO', 'FutureColumn']);

        const shownAgain = mergeHistoryColumnSettings(hidden, legacyColumns, ['engine', 'mode']);
        expect(shownAgain).toEqual(['ACO', 'FutureColumn', 'Type', 'Mode', 'Sharing:hidden']);
        expect(getHistoryVisibleFields(shownAgain, legacyColumns)).toEqual(['engine', 'mode']);
    });
});
