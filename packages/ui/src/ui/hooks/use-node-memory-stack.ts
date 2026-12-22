import {useMemo} from 'react';
import {useThemeType} from '@gravity-ui/uikit';

import {getGeneratedColor} from '../constants/colors';
import {type Node} from '../store/reducers/components/nodes/nodes/node';

export const useNodeMemoryStack = (memoryData: Node['memoryData']) => {
    const theme = useThemeType();

    return useMemo(() => {
        return memoryData?.map((item) => ({
            ...item,
            color: getGeneratedColor(item.name, theme),
        }));
    }, [memoryData, theme]);
};
