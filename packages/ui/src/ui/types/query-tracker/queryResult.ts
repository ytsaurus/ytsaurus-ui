import {type SortOrder} from '@gravity-ui/react-data-table';

import {type QueryResultMeta} from './api';
import {type DataType, type TypeArray} from '@ytsaurus/components';

export enum QueryResultState {
    Init = 'init',
    Loading = 'loading',
    Ready = 'ready',
    Error = 'error',
}
export type QueryResultLoadingState = {
    state: QueryResultState.Init | QueryResultState.Loading;
    resultReady?: false;
    page?: undefined;
};

export type QueryResultColumn = {
    name: string;
    displayName: string;
    type: DataType;
    yqlType: TypeArray;
};

export enum QueryResultsViewMode {
    Table = 'table',
    Scheme = 'scheme',
}

export type Result = {
    $tag?: string;
    wireValue: unknown;
    wireType: TypeArray;
    $formattedValue: string;
    $fullFormattedValue: string;
    $rawValue: string;
    $type: string;
    $value: unknown;
};

export type NumericListMode = 'list' | 'line' | 'area' | 'bar';

export type QueryResultReadyState = {
    state: QueryResultState.Ready;
    resultReady: true;
    results: Record<string, Result>[];
    columns: QueryResultColumn[];
    page: number;
    settings: {
        transposed?: boolean;
        viewMode?: QueryResultsViewMode;
        visibleColumns?: string[];
        numericListModes?: Record<string, NumericListMode>;
        pageSize: number;
        cellSize: number;
        sortOrder?: SortOrder | SortOrder[];
    };
    meta: QueryResultMeta;
};

export type QueryResultErrorState = {
    state: QueryResultState.Error;
    resultReady?: false;
    error: Error;
    page?: undefined;
};
export type QueryResult = QueryResultLoadingState | QueryResultReadyState | QueryResultErrorState;
