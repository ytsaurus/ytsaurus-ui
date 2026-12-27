import * as monaco from 'monaco-editor';
import {type QTEditorError} from '../../../../types/query-tracker/editor';
import {BaseDecorator} from './BaseDecorator';

function getMarkerSeverity(severity?: string) {
    if (severity === 'Info') {
        return monaco.MarkerSeverity.Info;
    }
    if (severity === 'Warning') {
        return monaco.MarkerSeverity.Warning;
    }

    return monaco.MarkerSeverity.Error;
}

export class ErrorDecorator extends BaseDecorator {
    setErrors(editorErrors: QTEditorError[], decorationClassName: string): void {
        const model = this.editor.getModel();
        if (!model) return;

        const markers: monaco.editor.IMarkerData[] = [];
        const decorations: monaco.editor.IModelDeltaDecoration[] = [];
        const lineNumbersSet = new Set<number>();

        editorErrors.forEach((error) => {
            const {attributes, message} = error;
            const range = new monaco.Range(
                attributes.start_position.row,
                attributes.start_position.column,
                attributes.end_position.row,
                attributes.end_position.column,
            );
            const {startLineNumber, startColumn, endLineNumber, endColumn} = range;

            const marker: monaco.editor.IMarkerData = {
                message,
                severity: getMarkerSeverity(error.markerSeverity),
                startLineNumber,
                startColumn,
                endLineNumber,
                endColumn,
            };
            markers.push(marker);

            if (
                marker.severity === monaco.MarkerSeverity.Error &&
                !lineNumbersSet.has(startLineNumber)
            ) {
                decorations.push({
                    range,
                    options: {
                        isWholeLine: true,
                        className: decorationClassName,
                    },
                });
                lineNumbersSet.add(startLineNumber);
            }
        });

        this.clearDecorations();
        this.collection.set(decorations);
        monaco.editor.setModelMarkers(model, 'query-tracker', markers);
    }
}
