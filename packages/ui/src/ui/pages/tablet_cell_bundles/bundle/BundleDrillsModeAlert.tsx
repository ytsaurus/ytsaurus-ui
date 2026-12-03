import React from 'react';
import {Alert} from '@gravity-ui/uikit';

import i18n from './i18n';

export const BundleDrillsModeAlert = () => {
    return (
        <Alert
            theme="warning"
            layout="horizontal"
            align="center"
            message={i18n('alert_drills-mode-enabled')}
        />
    );
};
