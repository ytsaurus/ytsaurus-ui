import React from 'react';

import {GraphColorsProvider} from '../../../Plan/GraphColors';
import {ProgressTabContent, type ProgressTabProps} from './ProgressTabContent/ProgressTabContent';

export function ProgressTab(props: ProgressTabProps) {
    return (
        <GraphColorsProvider>
            <ProgressTabContent {...props} />
        </GraphColorsProvider>
    );
}
