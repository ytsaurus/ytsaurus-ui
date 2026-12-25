import {ytApi} from '../ytApi';
import {getQueryForComparison} from './endpoint';

const queryComparisonApi = ytApi.injectEndpoints({
    endpoints: (build) => ({
        getQueryForComparison: build.query({
            queryFn: getQueryForComparison,
        }),
    }),
});

export const {useGetQueryForComparisonQuery} = queryComparisonApi;
