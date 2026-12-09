import React from 'react';
import {Text, useThemeValue} from '@gravity-ui/uikit';
import * as monaco from 'monaco-editor/editor/editor.api';

import {type FlowDynamicSpecPatch} from '../../../../../../shared/yt-types';
import ypath from '../../../../../common/thor/ypath';
import Loader from '../../../../../components/Loader/Loader';
import {YTErrorBlock} from '../../../../../containers/Block/Block';
import {useFlowDynamicSpecBaseQuery} from '../../../../../store/api/yt/flow';
import {useIntersectionEntry} from '../../../../../hooks/use-intersection';
import {MONACO_THEMES} from '../../../../../components/MonacoEditor/MonacoEditorThemes';
import {type UnipikaSettings} from '../../../../../components/Yson/StructuredYson/StructuredYsonTypes';
import {
    dynamicSpecPatchFragment,
    formatDynamicSpecFragment,
} from '../../../../../utils/flow/dynamic-spec';

import i18n from '../i18n';
import {restoreMonacoHoverDelegate} from './restoreMonacoHoverDelegate';

type Props = {base: unknown; patch: FlowDynamicSpecPatch; settings: UnipikaSettings};

export default function DynamicSpecPatchDiff({
    pipelinePath,
    version,
    patch,
    settings,
}: Omit<Props, 'base'> & {pipelinePath: string; version: string}) {
    const {currentData, error} = useFlowDynamicSpecBaseQuery({
        parameters: {pipeline_path: pipelinePath},
        version,
    });
    if (error) return <YTErrorBlock error={error} />;
    if (!currentData) return <Loader />;
    if (String(ypath.getValue(currentData.version)) !== version) {
        return <Text color="secondary">{i18n('context_patch-version-changed')}</Text>;
    }
    return <PatchDiffEditor base={currentData.spec} patch={patch} settings={settings} />;
}

function PatchDiffEditor({base, patch, settings}: Props) {
    const [element, setElement] = React.useState<HTMLDivElement | null>(null);
    const visible = useIntersectionEntry({
        element,
        options: {threshold: [0], rootMargin: '240px 0px'},
    })?.isIntersecting;
    const theme = useThemeValue();

    const [original, modified] = React.useMemo(() => {
        if (!visible) return [];

        const {before, after} = dynamicSpecPatchFragment(base, patch);
        return [
            formatDynamicSpecFragment(before, settings),
            formatDynamicSpecFragment(after, settings),
        ];
    }, [base, patch, settings, visible]);

    React.useEffect(() => {
        if (!element || original === undefined || modified === undefined) return;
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
        editor.getOriginalEditor().updateOptions({tabIndex: -1});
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
    }, [element, original, modified, theme]);

    return (
        <div
            ref={setElement}
            className="yt-flow-dynamic-spec__diff-editor"
            data-qa="dynamic-spec-patch-diff"
        />
    );
}
