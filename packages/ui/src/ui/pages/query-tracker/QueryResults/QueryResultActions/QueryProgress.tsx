import React from 'react';
import {Flex, Progress, Tooltip} from '@gravity-ui/uikit';
import {QueryStatus} from '../../../../types/query-tracker';
import {type QueryItem, isSingleProgress} from '../../../../types/query-tracker/api';
import {calculateQueryProgress} from '../helpers/calculateQueryProgress';
import {QueryEngine} from '../../../../../shared/constants/engines';

type ProgressItem = {key: string; tooltip: string; percent: number};

export function getQueryProgressItems({engine, state, progress}: QueryItem): ProgressItem[] {
    const isSupportedEngine = [QueryEngine.SPYT, QueryEngine.CHYT].includes(engine);
    const isActiveState = [QueryStatus.RUNNING, QueryStatus.COMPLETING].includes(state);
    if (!isSupportedEngine || !isActiveState || !progress) {
        return [];
    }

    if (isSingleProgress(progress)) {
        if (progress.spyt_progress === undefined && !progress.total_progress) {
            return [];
        }
        const percent = calculateQueryProgress(progress);
        return [{key: 'progress', tooltip: `${percent}%`, percent}];
    }

    return progress.progress.map((item) => {
        const percent = calculateQueryProgress(item);
        return {key: item.query_id, tooltip: `${item.query_id} - ${percent}%`, percent};
    });
}

export const QueryProgress = ({items}: {items: ProgressItem[]}) => {
    return (
        <Flex direction="column" gap={1}>
            {items.map(({key, tooltip, percent}) => {
                return (
                    <Tooltip key={key} content={tooltip}>
                        <div>
                            <Progress theme="info" size="xs" value={percent} />
                        </div>
                    </Tooltip>
                );
            })}
        </Flex>
    );
};
