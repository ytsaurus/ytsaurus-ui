import {fetchQuery} from '../../../actions/query-tracker/api';

type Params = {
    queryId: string;
    cluster: string;
    stage?: string;
};

export async function getQueryForComparison({queryId, stage}: Params) {
    try {
        const {engine, settings, query, files} = await fetchQuery({queryId, stage});

        return {data: {engine, settings, query, files}};
    } catch (error) {
        return {error};
    }
}
