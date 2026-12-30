import React from 'react';
import {ThemeProvider} from '@gravity-ui/uikit';

import {PipelineDynamicSpecStories} from '../__stories__';
import {MonacoHoverProbe} from './MonacoHoverProbe';

export const {
    Blame,
    Patches,
    WithTabs,
    LargePatch,
    Unsupported,
    NoPatchFeature,
    ZeroDiff,
    Authors,
    FourChanges,
} = PipelineDynamicSpecStories;

type ThemeProps = {theme: 'light' | 'dark' | 'system'};

export function ThemedFourChanges({theme}: ThemeProps) {
    return (
        <ThemeProvider theme={theme}>
            <FourChanges />
        </ThemeProvider>
    );
}

export function ThemedLargePatch({theme}: ThemeProps) {
    return (
        <ThemeProvider theme={theme}>
            <LargePatch />
        </ThemeProvider>
    );
}

export function ThemedZeroDiff({theme}: ThemeProps) {
    return (
        <ThemeProvider theme={theme}>
            <ZeroDiff />
        </ThemeProvider>
    );
}

export function FourChangesWithHover() {
    return (
        <>
            <FourChanges />
            <MonacoHoverProbe />
        </>
    );
}
