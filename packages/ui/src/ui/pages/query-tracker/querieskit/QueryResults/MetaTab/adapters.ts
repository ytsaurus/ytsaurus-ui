import {type ReactNode} from 'react';
import {type NavigationMetaConfig} from '@gravity-ui/querieskit';

import hammer from '../../../../../common/hammer';
import {type QueryItem} from '../../../../../types/query-tracker/api';

export function adaptQueryMeta(
    query: QueryItem,
    firstItems: {name: string; value: ReactNode}[],
    renderValue: (value: QueryItem[keyof QueryItem], key: string) => ReactNode,
): NavigationMetaConfig {
    return {
        groups: [
            {
                items: firstItems.concat(
                    Object.entries(query)
                        .filter(([key]) => key !== 'query' && key !== 'access_control_object')
                        .map(([key, value]) => ({
                            name: hammer.format.Readable(key),
                            value: renderValue(value, key),
                        })),
                ),
            },
        ],
    };
}
