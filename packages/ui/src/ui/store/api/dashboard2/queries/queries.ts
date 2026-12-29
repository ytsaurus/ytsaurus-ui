import map_ from 'lodash/map';

import format from '../../../../common/hammer/format';

import {type ListQueriesParams} from '../../../../../shared/yt-types';
import i18n from './i18n';
import {YTApiId, ytApiV4Id} from '../../../../rum/rum-wrap-api';
import {durationDates} from '../../../../utils/date';
import {type QueryStatus} from '../../../../types/query-tracker';
import {type QueriesListResponse} from '../../../../types/query-tracker/api';
import {type YTError} from '../../../../types';
import {UNKNOWN_ITEM_NAME} from '../../../../constants/dashboard2';
import {dateTimeParse} from '../../../../utils/date-utils';

type FetchQueriesArgs = {
    cluster: string;
    requests: ListQueriesParams[];
    id: string;
};

const makeRequests = (args: ListQueriesParams[]) =>
    map_(args, (arg) => ({
        command: 'list_queries' as const,
        parameters: {...arg},
    }));

export async function fetchQuerieslist({requests}: FetchQueriesArgs) {
    try {
        const response = await ytApiV4Id.executeBatch<QueriesListResponse[]>(
            YTApiId.queriesDashboard,
            {
                requests: makeRequests(requests),
            },
        );

        const {results} = response;

        let requestedQueriesErrors: YTError | undefined = {
            message: i18n('alert_something-went-wrong'),
            inner_errors: [],
        };

        const queries = map_(results, (item) => {
            if (item.error) {
                requestedQueriesErrors?.inner_errors?.push?.(item.error);
                return [];
            }
            if (!item?.output?.queries) {
                return [];
            }
            return map_(item.output.queries, (query) => ({
                author: query?.user || UNKNOWN_ITEM_NAME,
                general: {
                    name: query?.annotations?.title ?? i18n('value_no-name'),
                    state: (query?.state || format.NO_VALUE) as QueryStatus,
                    id: query?.id,
                },
                duration: durationDates(
                    String(query?.start_time || dateTimeParse('now')),
                    String(query?.finish_time || dateTimeParse('now')),
                ),
                engine: query?.engine === 'ql' ? 'yt_ql' : query?.engine || format.NO_VALUE,
                start_time: query?.start_time || format.NO_VALUE,
            }));
        });

        if (!requestedQueriesErrors?.inner_errors?.length) {
            requestedQueriesErrors = undefined;
        }

        return {data: {queries: queries.flat(), requestedQueriesErrors}};
    } catch (error) {
        return {error};
    }
}
