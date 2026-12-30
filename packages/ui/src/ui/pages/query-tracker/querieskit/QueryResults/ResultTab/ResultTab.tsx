import React, {useMemo} from 'react';
import cn from 'bem-cn-lite';
import {QueryResults} from '@gravity-ui/querieskit/modules/QueryResults';

import {useDispatch} from '../../../../../store/redux-hooks';
import {patchQueryResultSettings} from '../../../../../store/actions/query-tracker/queryResult';
import {maxFormattedLength} from '../../../../../utils/queries/format';
import type {ResultsTableProps} from '../../../QueryResultsView/ResultsTable/ResultsTable';
import {useQueryResultTableData} from '../../../QueryResultsView/ResultsTable/hooks/useQueryResultTableData';
import {INDEX_COLUMN, getSortedData, visualRowIndex} from '../../../QueryResultsView/rowSorting';
import {QueryResultsViewMode} from '../../../../../types/query-tracker/queryResult';
import type {QueryEngine} from '../../../../../../shared/constants/engines';
import {QueryFullResultList} from '../../../QueryResultsView/QueryFullResultList';
import {YQLSchemeTable} from '../../../QueryResultsView/YQLSchemeTable';
import i18n from '../../../QueryResultsView/i18n';
import {ResultTabActions} from './ResultTabActions';
import {adaptResultColumns, resultCellSettings} from './adapters';
import {useResultCharts} from './useResultCharts';

import './ResultTab.scss';

const b = cn('querieskit-result-tab');

type Props = ResultsTableProps & {engine: QueryEngine};

export const ResultTab = ({queryId, resultIndex, result, engine, onShowPreview}: Props) => {
    const dispatch = useDispatch();
    const {results, columns, visibleColumns, transposed, startIndex} =
        useQueryResultTableData(result);
    const {sortOrder} = result.settings;
    const chartRenderers = useResultCharts({queryId, resultIndex, result});
    const resultColumns = useMemo(() => adaptResultColumns(columns), [columns]);
    const rows = useMemo(
        () => getSortedData(results, resultColumns, sortOrder, startIndex),
        [results, resultColumns, sortOrder, startIndex],
    );
    const defaultColumns = useMemo(() => columns.map(({name}) => name), [columns]);

    const isSchema = result.settings.viewMode === QueryResultsViewMode.Scheme;
    const {full_result, is_truncated, data_statistics} = result.meta;

    return (
        <>
            {!isSchema && full_result && (
                <QueryFullResultList
                    engine={engine}
                    fullResult={full_result}
                    className={b('full-result')}
                />
            )}
            <QueryResults
                className={b()}
                {...resultCellSettings}
                {...chartRenderers}
                maxInlineTextLength={maxFormattedLength}
                columns={resultColumns}
                onCellPreview={({row, column, tag}) =>
                    onShowPreview(column.name, row[INDEX_COLUMN] - startIndex, tag)
                }
                columnVisibility={{
                    value: visibleColumns,
                    defaultValue: defaultColumns,
                    showSelectedCount: false,
                    onChange: (next) =>
                        dispatch(
                            patchQueryResultSettings(queryId, resultIndex, {visibleColumns: next}),
                        ),
                }}
                rows={rows}
                totalRows={data_statistics.row_count}
                view={isSchema ? 'schema' : 'result'}
                onViewChange={(view) =>
                    dispatch(
                        patchQueryResultSettings(queryId, resultIndex, {
                            viewMode:
                                view === 'schema'
                                    ? QueryResultsViewMode.Scheme
                                    : QueryResultsViewMode.Table,
                        }),
                    )
                }
                renderSchema={() => <YQLSchemeTable result={result} showHeading={false} />}
                toolbarContent={!isSchema && is_truncated && i18n('context_rows-truncated')}
                actions={
                    <ResultTabActions queryId={queryId} resultIndex={resultIndex} result={result} />
                }
                rowKey={(row) => row[INDEX_COLUMN]}
                visibleRowIndex={visualRowIndex}
                startIndex={startIndex}
                transposed={transposed}
                onTransposedChange={(value) =>
                    dispatch(patchQueryResultSettings(queryId, resultIndex, {transposed: value}))
                }
                sortOrder={Array.isArray(sortOrder) ? sortOrder : sortOrder && [sortOrder]}
                onSort={(next) =>
                    dispatch(patchQueryResultSettings(queryId, resultIndex, {sortOrder: next}))
                }
            />
        </>
    );
};
