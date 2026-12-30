import type {
    QueryResultCellOptions,
    QueryResultCellSettings,
} from '@gravity-ui/querieskit/components/QueryResultsTable';
import type {QueryResultColumn, Result} from '../../../../../types/query-tracker/queryResult';
import {unquote} from '../../../../../utils/string';
import {type WithIndex, getCellSortValue} from '../../../QueryResultsView/rowSorting';

type Row = Record<string, Result>;

export function adaptResultColumns(columns: QueryResultColumn[]) {
    return columns.map(({name, displayName, type, yqlType}) => ({
        name,
        header: displayName,
        type: yqlType,
        sortable: Boolean(type.simple),
        sortAccessor: (row: Row) => getCellSortValue(row[name]),
    }));
}

export const resultCellSettings = {
    formatterSettings: {treatValAsData: true, maxListSize: 50, copyMode: 'original'},
    maxVisibleLines: 5,
    collapseAfterLines: 8,
    getCellValue: ({row, column}) => row[column.name].wireValue,
    getCellType: ({row, column}) => row[column.name].wireType,
    getCellOptions: ({row, column}) => getResultCellOptions(row[column.name], false),
} satisfies QueryResultCellSettings<WithIndex<Row>>;

export function getResultCellOptions(cell: Result, hasChart: boolean): QueryResultCellOptions {
    if (hasChart) {
        // Only the loading fallback needs a short preview. QueriesKit copies the full wire value.
        return {
            formatterSettings: {maxListSize: 5, maxStringSize: 100},
            isIncomplete: false,
            disableTextExpansion: true,
        };
    }

    return {
        copyText: cell.$tag === 'url' ? unquote(cell.$rawValue) : undefined,
    };
}
