import React, {useRef} from 'react';
import cn from 'bem-cn-lite';
import SplitPane from 'react-split-pane';

import {type DialogControlProps} from '../../containers/Dialog/Dialog.types';
import MonacoEditor from '../../components/MonacoEditor';
import Icon from '../../components/Icon/Icon';

import TabbedContent from './TabbedContent';

import './EditTextWithPreview.scss';
import {type DropdownMenuItem} from '@gravity-ui/uikit';
import {type editor} from 'monaco-editor';

import i18n from './i18n';

const DEFAULT_SIZE = 350;
const block = cn('edit-text-with-preview');

export type EditTextWithPreviewProps = DialogControlProps<
    {value: string | undefined},
    {
        className?: string;
        editorActions?: Array<DropdownMenuItem>;
        editorTitle?: string;
        editorSubTitle?: string;
        disabled?: boolean;

        editorLang: 'markdown' | 'json';
        jsonSchema?: object;
        renderPreview: (value?: string) => React.ReactElement;

        minHeight?: number;

        initialShowPreview?: boolean;
    }
> & {initialSplitSize?: number | string};

EditTextWithPreview.isEmpty = (value: EditTextWithPreviewProps['value']) => {
    return !value;
};

EditTextWithPreview.getDefaultValue = () => {
    return {value: undefined};
};

export function EditTextWithPreview({
    value: valueProp,
    onChange: onChangeProp,
    editorLang,
    jsonSchema,
    editorActions,
    className,
    editorTitle = i18n('title_editor'),
    editorSubTitle,
    renderPreview,
    minHeight,
    initialShowPreview,
    disabled,
    initialSplitSize,
}: EditTextWithPreviewProps) {
    const editorRef = useRef<editor.IStandaloneCodeEditor>();
    const {value} = valueProp;

    const [showPreview, setShowPreview] = React.useState(initialShowPreview);
    const togglePreview = React.useCallback(() => {
        setShowPreview(!showPreview);
    }, [setShowPreview, showPreview]);

    const showHideAction: DropdownMenuItem = {
        text: !showPreview ? i18n('action_show-preview') : i18n('action_hide-preview'),
        iconStart: <Icon awesome={!showPreview ? 'eye' : 'eye-slash'} />,
        action: togglePreview,
    };

    const actions = showPreview ? editorActions : [...(editorActions ?? []), showHideAction];

    const onChange = React.useCallback(
        (nextValue: string) => {
            onChangeProp({value: nextValue});
        },
        [onChangeProp],
    );

    const left = (
        <TabbedContent
            key="editor"
            className={block('panel', {growable: !showPreview})}
            contentClassName={block('left')}
            name={editorTitle}
            subTitle={editorSubTitle}
            actions={actions}
            actionAsDropdown={showPreview}
        >
            <MonacoEditor
                value={value || ''}
                language={editorLang}
                jsonSchema={jsonSchema}
                className={block('monaco')}
                onChange={onChange}
                readOnly={disabled}
                editorRef={editorRef}
            />
        </TabbedContent>
    );

    const sizeRef = React.useRef<number | string>(initialSplitSize || DEFAULT_SIZE);

    const style = React.useMemo(() => {
        return minHeight ? {minHeight} : undefined;
    }, [minHeight]);

    const divProps = {className: block(null, className), style};

    if (!showPreview) {
        return <div {...divProps}>{left}</div>;
    }

    return (
        <div {...divProps}>
            <SplitPane
                allowResize={true}
                minSize={160}
                maxSize={-160}
                defaultSize={sizeRef.current}
                onDragFinished={(size) => {
                    sizeRef.current = size;
                }}
                {...{
                    children: [
                        left,
                        !showPreview ? null : (
                            <TabbedContent
                                key="preview"
                                className={block('panel')}
                                contentClassName={block('markdown')}
                                name={i18n('title_preview')}
                                actions={[showHideAction]}
                            >
                                {renderPreview ? renderPreview(value) : value}
                            </TabbedContent>
                        ),
                    ],
                }}
            />
        </div>
    );
}
