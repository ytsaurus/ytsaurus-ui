import React, {useRef, useState} from 'react';
import {Button, Flex, Icon, Popup} from '@gravity-ui/uikit';
import ArrowDownToLineIcon from '@gravity-ui/icons/svgs/arrow-down-to-line.svg';
import GearIcon from '@gravity-ui/icons/svgs/gear.svg';

import {useDispatch} from '../../../../../store/redux-hooks';
import {patchQueryResultSettings} from '../../../../../store/actions/query-tracker/queryResult';
import {QueryResultsViewMode} from '../../../../../types/query-tracker/queryResult';
import {QueryResultDownloadManager} from '../../../QueryResults/QueryResultActions/QueryResultDownloadManager';
import {TableColumnsSelector} from '../../../QueryResults/QueryResultActions/TableColumnsSelector';
import {EditQueryACOModal} from '../../../QueryACO/EditQueryACOModal/EditQueryACOModal';
import type {ResultsTableProps} from '../../../QueryResultsView/ResultsTable/ResultsTable';
import i18n from '../../../QuerySettingsButton/QuerySettingsButton/i18n';

type Props = Pick<ResultsTableProps, 'queryId' | 'resultIndex' | 'result'>;

export const ResultTabActions = ({queryId, resultIndex, result}: Props) => {
    const dispatch = useDispatch();
    const settingsButton = useRef<HTMLButtonElement>(null);
    const [settingsOpen, setSettingsOpen] = useState(false);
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
            <Button
                className="querieskit-result-tab__settings"
                ref={settingsButton}
                view="flat"
                aria-label={i18n('title_settings')}
                title={i18n('title_settings')}
                aria-expanded={settingsOpen}
                selected={settingsOpen}
                onClick={() => setSettingsOpen(!settingsOpen)}
            >
                <Icon data={GearIcon} size={16} />
            </Button>
            <Popup
                anchorElement={settingsButton.current}
                open={settingsOpen}
                placement="bottom-end"
                onOpenChange={setSettingsOpen}
            >
                <Flex direction="column" gap={1} className="g-spacing-p-2">
                    {showTable && (
                        <TableColumnsSelector
                            allColumns={result.columns}
                            columns={visibleColumns}
                            onChange={(columns) =>
                                dispatch(
                                    patchQueryResultSettings(queryId, resultIndex, {
                                        visibleColumns: columns,
                                    }),
                                )
                            }
                        />
                    )}
                    <EditQueryACOModal query_id={queryId} />
                </Flex>
            </Popup>
        </>
    );
};
