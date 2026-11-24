const HISTORY_FIELDS = [
    {id: 'engine', column: 'Type', visibleWhenMissing: false},
    {id: 'duration', column: 'Duration', visibleWhenMissing: false},
    {id: 'startTime', column: 'Started', visibleWhenMissing: false},
    // These fields did not exist in legacy settings, so absence means visible.
    {id: 'mode', column: 'Mode', visibleWhenMissing: true},
    {id: 'isPrivate', column: 'Sharing', visibleWhenMissing: true},
] as const;

type LegacyColumn = {name: string; checked: boolean};

export function getHistoryVisibleFields(
    storedColumns: readonly string[] | undefined,
    allowedColumns: readonly LegacyColumn[],
) {
    return HISTORY_FIELDS.filter(({column, visibleWhenMissing}) => {
        if (visibleWhenMissing) {
            return !storedColumns?.includes(`${column}:hidden`);
        }
        return allowedColumns.some(({name, checked}) => name === column && checked);
    }).map(({id}) => id);
}

export function mergeHistoryColumnSettings(
    storedColumns: readonly string[] | undefined,
    allowedColumns: readonly LegacyColumn[],
    visibleFields: readonly string[],
) {
    const selectedColumns =
        storedColumns ?? allowedColumns.filter(({checked}) => checked).map(({name}) => name);
    const managedColumns = HISTORY_FIELDS.flatMap(({column}) => [column, `${column}:hidden`]);

    // Both history views share the setting; preserve columns managed by the legacy view.
    const otherColumns = selectedColumns.filter((name) => !managedColumns.includes(name));
    const visibleColumns = HISTORY_FIELDS.filter(({id}) => visibleFields.includes(id)).map(
        ({column}) => column,
    );
    // Explicit markers distinguish a user's choice from an older saved selection.
    const hiddenColumns = HISTORY_FIELDS.filter(
        ({id, visibleWhenMissing}) => visibleWhenMissing && !visibleFields.includes(id),
    ).map(({column}) => `${column}:hidden`);

    return [...otherColumns, ...visibleColumns, ...hiddenColumns];
}
