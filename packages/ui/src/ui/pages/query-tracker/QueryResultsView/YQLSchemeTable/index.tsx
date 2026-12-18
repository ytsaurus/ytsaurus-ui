import DataTable, {type Column, type Settings} from '@gravity-ui/react-data-table';
import React from 'react';
import {Text} from '@gravity-ui/uikit';
import {
    type QueryResultColumn,
    type QueryResultReadyState,
} from '../../../../types/query-tracker/queryResult';
import block from 'bem-cn-lite';
import './index.scss';
import {MOVING} from '@gravity-ui/react-data-table/build/esm/lib/constants';
import {DataTypeComponent as DataType} from '@ytsaurus/components';

const b = block('query-result-scheme');

const settings: Settings = {
    sortable: false,
    displayIndices: true,
    stripedRows: true,
    externalSort: true,
    stickyHead: MOVING,
    stickyTop: 0,
};

const config: Column<QueryResultColumn>[] = [
    {
        name: 'name',
        header: 'Name',
        sortable: false,
        width: 'auto',
        render({row}) {
            return (
                <span className={b('item')}>
                    <span className={b('name')} title={row.name}>
                        {row.name}
                    </span>
                </span>
            );
        },
    },
    {
        name: 'type',
        header: 'Type',
        width: 'auto',
        sortable: false,
        render({row}) {
            return <DataType {...row.type} />;
        },
    },
];

const SchemeTable = React.memo(function SchemeTable({result}: {result: QueryResultReadyState}) {
    return (
        <DataTable
            theme="yandex-cloud"
            columns={config}
            data={result.columns}
            startIndex={1}
            settings={settings}
        />
    );
});

export function YQLSchemeTable({
    result,
    className,
    showHeading = true,
}: {
    result: QueryResultReadyState;
    className?: string;
    showHeading?: boolean;
}) {
    return (
        <div className={b(null, className)}>
            {showHeading && (
                <Text variant="subheader-2" as="div" className={b('title')}>
                    Scheme
                </Text>
            )}
            <div className={b('table-wrap')}>
                <SchemeTable result={result} />
            </div>
        </div>
    );
}
