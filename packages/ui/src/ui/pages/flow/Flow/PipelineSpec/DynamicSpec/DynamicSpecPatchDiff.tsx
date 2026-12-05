import React from 'react';
import {useThemeValue} from '@gravity-ui/uikit';
import * as monaco from 'monaco-editor/editor/editor.api';

import {type FlowDynamicSpecPatch} from '../../../../../../shared/yt-types';
import {MONACO_THEMES} from '../../../../../components/MonacoEditor/MonacoEditorThemes';
import {type UnipikaSettings} from '../../../../../components/Yson/StructuredYson/StructuredYsonTypes';
import {
    dynamicSpecPatchFragment,
    formatDynamicSpecFragment,
} from '../../../../../utils/flow/dynamic-spec';

type Props = {base: unknown; patch: FlowDynamicSpecPatch; settings: UnipikaSettings};

export default function DynamicSpecPatchDiff({base, patch, settings}: Props) {
    const container = React.useRef<HTMLDivElement>(null);
    const theme = useThemeValue();
    const {original, modified} = React.useMemo(() => {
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
        return {
            original: formatDynamicSpecFragment(before, format),
            modified: formatDynamicSpecFragment(after, format),
        };
    }, [base, patch, settings]);

    React.useEffect(() => {
        const element = container.current!;
        const editor = monaco.editor.createDiffEditor(element, {
            theme: MONACO_THEMES[theme],
            readOnly: true,
            domReadOnly: true,
            automaticLayout: true,
            renderSideBySide: false,
            renderIndicators: true,
            renderMarginRevertIcon: false,
            renderGutterMenu: false,
            renderOverviewRuler: false,
            hideUnchangedRegions: {enabled: original !== modified, contextLineCount: 3},
            lineNumbers: 'off',
            minimap: {enabled: false},
            folding: false,
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            scrollbar: {alwaysConsumeMouseWheel: false},
        });
        const before = monaco.editor.createModel(original);
        const after = monaco.editor.createModel(modified);
        const updateHeight = () => {
            element.style.height = editor.getModifiedEditor().getContentHeight() + 'px';
        };
        editor.getModifiedEditor().onDidContentSizeChange(updateHeight);
        editor.setModel({original: before, modified: after});
        updateHeight();
        return () => {
            editor.dispose();
            before.dispose();
            after.dispose();
        };
    }, [original, modified, theme]);

    return <div ref={container} data-qa="dynamic-spec-patch-diff" />;
}
