import forEach_ from 'lodash/forEach';

// @ts-expect-error
import ypath from '@ytsaurus/interface-helpers/lib/ypath';

import {type YTError, type YTErrorRaw} from '../../@types/types';
import {type BatchResults, type BatchResultsItem} from '../yt-types';

export function createErrorFromData<T extends object>(data: T): Error & T {
    return Object.assign(new Error(), data);
}

export class UIBatchError implements YTError {
    message = '';

    code?: number;
    attributes?: any;
    inner_errors?: YTError[];

    constructor(error: string | YTError<{attributes?: object}>) {
        delete this.code;
        delete this.attributes;
        delete this.inner_errors;

        if (typeof error === 'string') {
            this.message = error;
        } else {
            Object.assign(this, error);
        }
    }
}

export function getBatchError(
    batchResults: Array<BatchResultsItem>,
    message: string,
): YTError | undefined {
    return splitBatchResults(batchResults, new UIBatchError(message)).error;
}

type SplitBatchTupleResults<T extends unknown[]> = Omit<
    SplitedBatchResults<T[number]>,
    'error' | 'results'
> &
    ({error: undefined; results: T} | {error: YTError; results: Array<T[number]>});

// Ignored errors remove entries even when error is undefined; only the no-ignore overload preserves tuples.
export function splitBatchResults<T extends unknown[]>(
    batchResults: BatchResults<T>,
    inputError: string | UIBatchError,
): SplitBatchTupleResults<T>;
export function splitBatchResults<T = unknown>(
    batchResults: Array<BatchResultsItem<T>>,
    inputError: string | UIBatchError,
    options?: {ignoreErrorCodes?: Array<number>},
): SplitedBatchResults<T>;

export function splitBatchResults<T = unknown>(
    batchResults: Array<BatchResultsItem<T>>,
    inputError: string | UIBatchError,
    {ignoreErrorCodes}: {ignoreErrorCodes?: Array<number>} = {},
): SplitedBatchResults<T> {
    const dstError: UIBatchError =
        typeof inputError === 'string' ? new UIBatchError(inputError) : inputError;

    const ignoreCodes = new Set<number | undefined>(ignoreErrorCodes);
    const errorIgnoredIndices: Array<number> = [];

    const innerErrors: Array<YTError> = [];
    const results: Array<T> = [];
    const outputs: Array<T | undefined> = [];
    const errorIndices: Array<number> = [];
    const resultIndices: Array<number> = [];
    forEach_(batchResults, (res, index) => {
        const {error, output} = res;
        outputs.push(output);
        if (error) {
            if (ignoreCodes.has(error.code)) {
                errorIgnoredIndices.push(index);
            } else {
                innerErrors.push(error);
                errorIndices.push(index);
            }
        } else {
            results.push(output!);
            resultIndices.push(index);
        }
    });

    if (innerErrors.length) {
        dstError.inner_errors = dstError.inner_errors ?? [];
        dstError.inner_errors.push(...innerErrors);
    }

    const error = !innerErrors.length ? undefined : dstError;
    return {
        error: error as UIBatchError,
        results,
        outputs,
        errorIndices,
        resultIndices,
        errorIgnoredIndices,
    };
}

export interface SplitedBatchResults<T> {
    error: YTError | undefined;
    results: Array<T>;
    outputs: Array<T | undefined>;
    errorIndices: Array<number>;
    resultIndices: Array<number>;
    errorIgnoredIndices: Array<number>;
}

export function getYtErrorCode(error: YTErrorRaw | unknown): number {
    return ypath.getNumberBase(error, '/code', NaN);
}

export function findErrorByCode(error: YTError, code: number): YTError | undefined {
    const currentCode = getYtErrorCode(error);
    if (currentCode === code) {
        return error;
    }

    if (error?.inner_errors) {
        for (const inner of error.inner_errors) {
            const found = findErrorByCode(inner, code);
            if (found) {
                return found;
            }
        }
    }
    return undefined;
}
