import React from 'react';
import {Icon} from '@gravity-ui/uikit';
import ArrowDownToLineIcon from '@gravity-ui/icons/svgs/arrow-down-to-line.svg';

import {QueryResultsViewMode} from '../../../../../types/query-tracker/queryResult';
import {QueryResultDownloadManager} from '../../../QueryResults/QueryResultActions/QueryResultDownloadManager';
import {EditQueryACOModal} from '../../../QueryACO/EditQueryACOModal/EditQueryACOModal';
import type {ResultsTableProps} from '../../../QueryResultsView/ResultsTable/ResultsTable';

type Props = Pick<ResultsTableProps, 'queryId' | 'resultIndex' | 'result'>;

export const ResultTabActions = ({queryId, resultIndex, result}: Props) => {
    const {viewMode, visibleColumns} = result.settings;
    const showTable = viewMode !== QueryResultsViewMode.Scheme;

    return (
        <>
            {showTable && (
                <QueryResultDownloadManager
                    buttonView="flat"
                    buttonIcon={<Icon data={ArrowDownToLineIcon} size={16} />}
                    queryId={queryId}
                    resultIndex={resultIndex}
                    allColumns={result.columns}
                    visibleColumns={visibleColumns}
                />
            )}
            <EditQueryACOModal query_id={queryId} />
        </>
    );
};
