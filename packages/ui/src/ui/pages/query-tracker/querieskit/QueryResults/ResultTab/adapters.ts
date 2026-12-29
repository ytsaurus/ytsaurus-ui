import type {QueryResultCellSettings} from '@gravity-ui/querieskit/components/QueryResultsTable';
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
    getCellOptions: ({row, column}) => {
        const cell = row[column.name];
        // YT copies the link text (or href) rather than the serialized tagged value.
        if (cell.$tag === 'url') {
            return {copyText: unquote(cell.$rawValue)};
        }
        return {};
    },
} satisfies QueryResultCellSettings<WithIndex<Row>>;
