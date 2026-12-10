import React from 'react';
import {useThemeValue} from '@gravity-ui/uikit';
import * as monaco from 'monaco-editor/editor/editor.api';

import {type FlowDynamicSpecPatch} from '../../../../../../shared/yt-types';
import Loader from '../../../../../components/Loader/Loader';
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

    const container = visible ? element : null;
    const editorRef = React.useRef<monaco.editor.IStandaloneDiffEditor | null>(null);

    const [original, modified] = React.useMemo(() => {
        if (!container || base === undefined) return [];
        const {before, after} = dynamicSpecPatchFragment(base, patch);
        return [
            formatDynamicSpecFragment(before, settings),
            formatDynamicSpecFragment(after, settings),
        ];
    }, [container, base, patch, settings]);

    React.useEffect(() => {
        if (!container || original === undefined || modified === undefined) return;
        const options = {
            theme: MONACO_THEMES[theme],
            hideUnchangedRegions: {enabled: original !== modified, contextLineCount: 3},
        };
        if (editorRef.current) {
            const models = editorRef.current.getModel();
            if (models) {
                if (models.original.getValue() !== original) models.original.setValue(original);
                if (models.modified.getValue() !== modified) models.modified.setValue(modified);
            }
            editorRef.current.updateOptions(options);
            return;
        }
        const editor = monaco.editor.createDiffEditor(container, {
            ...options,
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
            lineNumbers: 'off',
            minimap: {enabled: false},
            folding: false,
            scrollBeyondLastLine: false,
            scrollbar: {alwaysConsumeMouseWheel: false},
        });
        editor.getOriginalEditor().updateOptions({tabIndex: -1});
        restoreMonacoHoverDelegate();
        const originalModel = monaco.editor.createModel(original);
        const modifiedModel = monaco.editor.createModel(modified);
        const updateHeight = () => {
            container.style.height = editor.getModifiedEditor().getContentHeight() + 'px';
        };
        editor.getModifiedEditor().onDidContentSizeChange(updateHeight);
        editor.setModel({original: originalModel, modified: modifiedModel});
        editorRef.current = editor;
        updateHeight();
    }, [container, original, modified, theme]);

    React.useEffect(() => {
        if (!container) return;
        return () => {
            const editor = editorRef.current;
            const models = editor?.getModel();
            editor?.dispose();
            models?.original.dispose();
            models?.modified.dispose();
            editorRef.current = null;
        };
    }, [container]);

    if (base === undefined) return <Loader />;

    return (
        <div
            ref={setElement}
            className="yt-flow-dynamic-spec__diff-editor"
            data-qa="dynamic-spec-patch-diff"
        />
    );
}
