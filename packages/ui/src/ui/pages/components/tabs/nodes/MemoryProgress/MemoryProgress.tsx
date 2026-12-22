import React from 'react';
import cn from 'bem-cn-lite';
import {Progress} from '@gravity-ui/uikit';
import {Tooltip} from '@ytsaurus/components';

import hammer from '../../../../../common/hammer';
import {useSelector} from '../../../../../store/redux-hooks';
import {selectSettingsData} from '../../../../../store/selectors/settings/settings-base';

import './MemoryProgress.scss';

const block = cn('nodes-memory');

type MemoryProgressProps = {
    memoryText: string;
    memoryData?: Array<MemoryData>;
};

type MemoryData = {
    color: string;
    name: string;
    value: number;
    rawData?: {used?: number; limit?: number};
};

const MemoryProgress = ({memoryText, memoryData = []}: MemoryProgressProps) => {
    const showAll = useSelector(
        (state) => selectSettingsData(state)['global::components::memoryPopupShowAll'],
    );

    const renderItem = (item: MemoryData) => {
        const {used, limit} = item.rawData ?? {};

        if (!showAll && !used) {
            return null;
        }

        return (
            <li key={item.name} className={block('category')}>
                <div className={block('category-legend')}>
                    <div
                        className={block('category-legend-color')}
                        style={{backgroundColor: item.color}}
                    />
                    <strong className={block('category-legend-title')}>
                        {hammer.format['ReadableField'](item.name)}
                    </strong>
                </div>
                <div className={block('category-data')}>
                    <span>{hammer.format['Bytes'](used)}</span>
                    {typeof limit === 'number' && ' / '}
                    {typeof limit === 'number' && <span>{hammer.format['Bytes'](limit)}</span>}
                </div>
            </li>
        );
    };

    const content = memoryData.length > 0 && (
        <div className={block('popup', 'tooltip-content')}>
            <ul className={block('content')}>{memoryData.map(renderItem)}</ul>
        </div>
    );

    return (
        <Tooltip className={block()} content={content} placement="auto">
            <div>
                <Progress stack={memoryData} text={memoryText} />
            </div>
        </Tooltip>
    );
};

export default MemoryProgress;
