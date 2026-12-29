import type {QueryResultsTableProps} from '@gravity-ui/querieskit/components/QueryResultsTable';
import type {Column} from '@gravity-ui/react-data-table';
import {type Type, parseV3Type} from '@ytsaurus/components';
import ypath from '../../../../../common/thor/ypath';
import type {QueryResultMeta, QueryResultMetaScheme} from '../../../../../types/query-tracker/api';
import type {Result} from '../../../../../types/query-tracker/queryResult';
import {INDEX_COLUMN} from '../../../QueryResultsView/YQLTable/YQLTable';

type IndexedRow = Record<string, Result> & {[INDEX_COLUMN]: number};

type Params = {
    tableColumns: Column<IndexedRow>[];
    schema: QueryResultMeta['schema'];
    primitiveTypes: Set<string>;
    startIndex: number;
};

export function adaptResultColumns({
    tableColumns,
    schema,
    primitiveTypes,
    startIndex,
}: Params): QueryResultsTableProps<IndexedRow>['columns'] {
    const fields: QueryResultMetaScheme[] = ypath.getValue(schema) ?? [];
    const types = new Map(
        fields.map(({name, type_v3}) => [name, parseV3Type(type_v3 as Type, primitiveTypes)]),
    );

    return tableColumns.map((column) => ({
        name: column.name,
        type: types.get(column.name) ?? ['UnknownType'],
        header: column.header,
        sortable: column.sortable,
        align: column.align,
        // Redux preview and inline expansion address the original row on the current page.
        render: ({row, value}) =>
            column.render?.({row, value, index: row[INDEX_COLUMN] - startIndex}),
    }));
}
