import React, {type FC, useEffect} from 'react';
import {type QueryItem} from '../../../types/query-tracker/api';
import {useDispatch} from '../../../store/redux-hooks';
import {loadQueryResult} from '../../../store/actions/query-tracker/queryResult';
import {QueryResultsView} from '../QueryResultsView';

type Props = {
    query: QueryItem;
    resultIndex: number;
    active: boolean;
};

export const QueryResultContainer: FC<Props> = ({query, resultIndex, active}) => {
    const dispatch = useDispatch();

    useEffect(() => {
        if (active) {
            dispatch(loadQueryResult(query.id, resultIndex));
        }
    }, [active, dispatch, query.id, resultIndex]);

    return <QueryResultsView query={query} index={resultIndex} />;
};
