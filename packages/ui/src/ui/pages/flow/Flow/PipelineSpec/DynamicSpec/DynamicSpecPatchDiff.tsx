import React from 'react';
import {useThemeValue} from '@gravity-ui/uikit';
import * as monaco from 'monaco-editor/editor/editor.api';

import {type FlowDynamicSpecPatch} from '../../../../../../shared/yt-types';
import {useIntersectionEntry} from '../../../../../hooks/use-intersection';
import {MONACO_THEMES} from '../../../../../components/MonacoEditor/MonacoEditorThemes';
import {type UnipikaSettings} from '../../../../../components/Yson/StructuredYson/StructuredYsonTypes';
import {
    dynamicSpecPatchFragment,
    formatDynamicSpecFragment,
} from '../../../../../utils/flow/dynamic-spec';

import {restoreMonacoHoverDelegate} from './restoreMonacoHoverDelegate';

type Props = {base: unknown; patch: FlowDynamicSpecPatch; settings: UnipikaSettings};

export default function DynamicSpecPatchDiff({base, patch, settings}: Props) {
    const [element, setElement] = React.useState<HTMLDivElement | null>(null);
    const visible = useIntersectionEntry({
        element,
        options: {threshold: [0], rootMargin: '240px 0px'},
    })?.isIntersecting;
    const theme = useThemeValue();

    React.useEffect(() => {
        if (!element || !visible) return;

        const {before, after} = dynamicSpecPatchFragment(base, patch);
        const format = {
            ...settings,
            asHTML: false,
            format: 'yson',
            indent: 2,
            compact: false,
            break: true,
            nonBreakingIndent: false,
        };
        const original = formatDynamicSpecFragment(before, format);
        const modified = formatDynamicSpecFragment(after, format);
        const editor = monaco.editor.createDiffEditor(element, {
            theme: MONACO_THEMES[theme],
            readOnly: true,
            domReadOnly: true,
            automaticLayout: true,
            renderSideBySide: false,
            renderIndicators: false,
            renderLineHighlight: 'none',
            lineDecorationsWidth: 0,
            glyphMargin: false,
            renderMarginRevertIcon: false,
            renderGutterMenu: false,
            renderOverviewRuler: false,
            overviewRulerLanes: 0,
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true,
            hideUnchangedRegions: {enabled: original !== modified, contextLineCount: 3},
            lineNumbers: 'off',
            minimap: {enabled: false},
            folding: false,
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            scrollbar: {alwaysConsumeMouseWheel: false},
        });
        restoreMonacoHoverDelegate();
        const originalModel = monaco.editor.createModel(original);
        const modifiedModel = monaco.editor.createModel(modified);
        const updateHeight = () => {
            element.style.height = editor.getModifiedEditor().getContentHeight() + 'px';
        };
        editor.getModifiedEditor().onDidContentSizeChange(updateHeight);
        editor.setModel({original: originalModel, modified: modifiedModel});
        updateHeight();
        return () => {
            editor.dispose();
            originalModel.dispose();
            modifiedModel.dispose();
        };
    }, [base, element, patch, settings, theme, visible]);

    return (
        <div
            ref={setElement}
            className="yt-flow-dynamic-spec__diff-editor"
            data-qa="dynamic-spec-patch-diff"
        />
    );
}
