import React from 'react';

import * as stories from '../__stories__/Accounts.stories';

export function Default() {
    return stories.Default.render?.();
}

export function DefaultLarge() {
    return <div style={{width: 1000, height: 600}}>{stories.Default.render?.()}</div>;
}

export function Empty() {
    return stories.Empty.render?.();
}

export function Error() {
    return stories.Error.render?.();
}
