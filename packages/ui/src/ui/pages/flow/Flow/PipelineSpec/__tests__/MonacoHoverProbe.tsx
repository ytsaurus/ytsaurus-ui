import React from 'react';
// @ts-expect-error Monaco does not ship declarations for this module.
import {createInstantHoverDelegate} from 'monaco-editor/base/browser/ui/hover/hoverDelegateFactory';

export function MonacoHoverProbe() {
    const [created, setCreated] = React.useState(false);

    return (
        <button
            onClick={() => {
                // SuggestWidgetStatus uses this factory when creating its action bars.
                createInstantHoverDelegate().dispose();
                setCreated(true);
            }}
        >
            {created ? 'Hover created' : 'Create hover'}
        </button>
    );
}
