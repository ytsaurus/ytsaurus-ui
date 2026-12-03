import {type ComponentProps, type ReactElement} from 'react';
import {ColumnCell} from '../ColumnCell';
import {columnCellStoryBaseArgsForVisual, columnCellStoryFrameStyle} from '../columnCellStorySetup';

const noopPreview = () => {};
const columnCellBaseProps = {
    ...columnCellStoryBaseArgsForVisual,
    logError: () => undefined,
} as unknown as ComponentProps<typeof ColumnCell>;
const columnCellVisualTree = (cell: ReactElement) => (
    <div style={columnCellStoryFrameStyle}>{cell}</div>
);

export function Default() {
    return columnCellVisualTree(
        <ColumnCell {...columnCellBaseProps} onShowPreview={noopPreview} />,
    );
}

export function YqlInt64() {
    return columnCellVisualTree(
        <ColumnCell
            {...columnCellBaseProps}
            value={[42, 0]}
            yqlTypes={[['DataType', 'Int64']]}
            onShowPreview={noopPreview}
        />,
    );
}

export function YsonNumber() {
    return columnCellVisualTree(
        <ColumnCell
            {...columnCellBaseProps}
            yqlTypes={null}
            useYqlTypes={false}
            value={42}
            onShowPreview={noopPreview}
        />,
    );
}

export function IncompleteYson() {
    return columnCellVisualTree(
        <ColumnCell
            {...columnCellBaseProps}
            yqlTypes={null}
            useYqlTypes={false}
            value={{$incomplete: true, $value: 'Truncated…'}}
            onShowPreview={noopPreview}
        />,
    );
}

export function RawString() {
    return columnCellVisualTree(
        <ColumnCell
            {...columnCellBaseProps}
            yqlTypes={null}
            useYqlTypes={false}
            allowRawStrings
            value={{$type: 'string', $value: '"hello"'}}
            onShowPreview={noopPreview}
        />,
    );
}
