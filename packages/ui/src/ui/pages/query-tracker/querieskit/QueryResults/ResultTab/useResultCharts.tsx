import React, {useMemo} from 'react';
import type {QueryResultsTableProps} from '@gravity-ui/querieskit/components/QueryResultsTable';

import type {Result} from '../../../../../types/query-tracker/queryResult';
import {INDEX_COLUMN, type WithIndex} from '../../../QueryResultsView/rowSorting';
import {LazyCellChart} from './LazyCellChart';
import {getResultCellOptions} from './adapters';
import {type GetCellChart, createCellChartResolver} from './getCellChart';

type ResultRow = WithIndex<Record<string, Result>>;
type ChartRenderers = Pick<
    QueryResultsTableProps<ResultRow>,
    'getCellOptions' | 'renderCellContent'
>;

export function useResultCharts(getCellChart: GetCellChart): ChartRenderers {
    return useMemo(() => {
        const getChart = createCellChartResolver(getCellChart);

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

        return {getCellOptions, renderCellContent};
    }, [getCellChart]);
}
