import type {Column, OrderType, SortOrder} from '@gravity-ui/react-data-table';
import hammer from '../../../common/hammer';

export const INDEX_COLUMN = Symbol('__index__');

export type SortCell = {
    $type: string;
    $value: unknown;
    $sortValue?: number | string;
};

export function getCellSortValue(cell?: SortCell) {
    if (cell?.$sortValue !== undefined) {
        return cell.$sortValue;
    }

    const value = cell?.$value;
    if (value === null || value === undefined) {
        return value;
    }

    switch (cell?.$type) {
        case 'yql.int8':
        case 'yql.int16':
        case 'yql.int32':
        case 'yql.int64':
        case 'yql.uint8':
        case 'yql.uint16':
        case 'yql.uint32':
        case 'yql.uint64':
            return getIntegerSortValue(value);
        case 'yql.float':
        case 'yql.double':
            if (typeof value === 'string') {
                return value.trim() ? Number(value) : NaN;
            }
            return typeof value === 'number' ? value : NaN;
        default:
            return value;
    }
}

function getIntegerSortValue(value: unknown) {
    if (typeof value === 'string' && !value.trim()) {
        return NaN;
    }
    if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'bigint') {
        return NaN;
    }
    try {
        // Keep all 64-bit integer digits; Number would lose precision.
        return BigInt(value);
    } catch {
        return NaN;
    }
}

type Comparator<T> = (v1: T, v2: T) => number;
function generateSortingFunction<T>(column: Column<T>, order: OrderType): Comparator<T> {
    const compareValue = order;

    return (row1, row2) => {
        let value1;
        let value2;
        if (typeof column.sortAccessor === 'function') {
            value1 = column.sortAccessor(row1);
            value2 = column.sortAccessor(row2);
        }

        if (Number.isNaN(value1) && !Number.isNaN(value2)) {
            return Number(compareValue);
        }
        if (Number.isNaN(value2) && !Number.isNaN(value1)) {
            return Number(-compareValue);
        }
        /* eslint-disable no-eq-null, eqeqeq */
        // Comparison with null made here intentionally
        // to exclude multiple comparison with undefined and null

        if (value1 == null && value2 != null) {
            return Number(-compareValue);
        }
        if (value2 == null && value1 != null) {
            return Number(compareValue);
        }
        /* eslint-enable no-eq-null, eqeqeq */

        if (value1 < value2) {
            return Number(-compareValue);
        }
        if (value1 > value2) {
            return Number(compareValue);
        }
        return 0;
    };
}

export type WithIndex<T> = T & {[INDEX_COLUMN]: number};
export function getSortedData<T>(
    data: T[],
    dataColumns: Column<T>[],
    sortOrder?: SortOrder | SortOrder[],
    startIndex = 0,
): WithIndex<T>[] {
    const indexedData = data.map((row, index) => ({[INDEX_COLUMN]: startIndex + index, ...row}));
    if (!sortOrder) {
        return indexedData;
    }
    const sortOrderArray = Array.isArray(sortOrder) ? sortOrder : [sortOrder];
    const columns = new Map(dataColumns.map((column) => [column.name, column]));
    const comparators = sortOrderArray.flatMap(({columnId, order}) => {
        const column = columns.get(columnId);

        return column ? [generateSortingFunction(column, order)] : [];
    });

    if (comparators.length) {
        indexedData.sort((row1, row2) => {
            for (const compare of comparators) {
                const comparison = compare(row1, row2);
                if (comparison) {
                    return comparison;
                }
            }

            return row1[INDEX_COLUMN] - row2[INDEX_COLUMN];
        });
    }

    return indexedData;
}

export function visualRowIndex<T>(row: WithIndex<T>) {
    return hammer.format['Number'](row[INDEX_COLUMN]);
}
