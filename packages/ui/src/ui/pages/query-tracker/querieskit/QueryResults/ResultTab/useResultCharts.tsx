import React, {useMemo} from 'react';
import {Flex, Tooltip} from '@gravity-ui/uikit';
import {
    type QueryResultsTableProps,
    formatQueryResultType,
} from '@gravity-ui/querieskit/components/QueryResultsTable';

import {isNumericListType} from '../../../../../components/SchemaDataType/dataTypes';
import {patchQueryResultSettings} from '../../../../../store/actions/query-tracker/queryResult';
import {useDispatch} from '../../../../../store/redux-hooks';
import type {
    NumericListMode,
    QueryResultColumn,
    Result,
} from '../../../../../types/query-tracker/queryResult';
import type {ResultsTableProps} from '../../../QueryResultsView/ResultsTable/ResultsTable';
import {INDEX_COLUMN, type WithIndex} from '../../../QueryResultsView/rowSorting';
import {LazyCellChart} from './LazyCellChart';
import {NumericListMenu} from './NumericListMenu';
import {getResultCellOptions} from './adapters';
import {createCellChartResolver} from './getCellChart';

type ResultRow = WithIndex<Record<string, Result>>;
type Params = Pick<ResultsTableProps, 'queryId' | 'resultIndex' | 'result'>;
type ChartRenderers = Pick<
    QueryResultsTableProps<ResultRow>,
    'getCellOptions' | 'renderCellContent' | 'renderColumnHeader'
>;

function getNumericListModes(
    columns: QueryResultColumn[],
    numericListModes?: Record<string, NumericListMode>,
) {
    const modes = new Map<string, NumericListMode>();
    for (const {name, yqlType} of columns) {
        if (isNumericListType(yqlType)) {
            const mode =
                numericListModes && Object.hasOwn(numericListModes, name)
                    ? numericListModes[name]
                    : 'list';
            modes.set(name, mode);
        }
    }

    return modes;
}

export function useResultCharts({queryId, resultIndex, result}: Params): ChartRenderers {
    const dispatch = useDispatch();
    const {
        columns,
        settings: {numericListModes},
    } = result;

    const resolveChart = useMemo(createCellChartResolver, []);

    return useMemo(() => {
        const modes = getNumericListModes(columns, numericListModes);
        const getChart = (cell: Result, name: string) => resolveChart(cell, name, modes.get(name));

        const getCellOptions: ChartRenderers['getCellOptions'] = ({row, column}) => {
            const cell = row[column.name];

            return getResultCellOptions(cell, Boolean(getChart(cell, column.name)));
        };

        const renderCellContent: ChartRenderers['renderCellContent'] = (context) => {
            const {row, column, defaultContent, isIncomplete, expanded} = context;
            if (isIncomplete || expanded) {
                return undefined;
            }

            const chart = getChart(row[column.name], column.name);
            if (!chart) {
                return undefined;
            }

            return (
                <React.Suspense fallback={defaultContent}>
                    <LazyCellChart
                        {...chart}
                        title={`${column.name} #${row[INDEX_COLUMN]}`}
                        fallback={defaultContent}
                    />
                </React.Suspense>
            );
        };

        if (!modes.size) {
            return {getCellOptions, renderCellContent};
        }

        const renderColumnHeader: ChartRenderers['renderColumnHeader'] = ({name, header, type}) => {
            const title = (
                <Tooltip content={formatQueryResultType(type)}>
                    <span>{header ?? name}</span>
                </Tooltip>
            );
            const mode = modes.get(name);
            if (!mode) {
                return title;
            }

            const onChange = (next: NumericListMode) => {
                dispatch(
                    patchQueryResultSettings(queryId, resultIndex, {
                        numericListModes: {...numericListModes, [name]: next},
                    }),
                );
            };

            return (
                <Flex alignItems="center" gap={1}>
                    {title}
                    <NumericListMenu column={name} mode={mode} onChange={onChange} />
                </Flex>
            );
        };

        return {getCellOptions, renderCellContent, renderColumnHeader};
    }, [columns, numericListModes, dispatch, queryId, resultIndex, resolveChart]);
}
