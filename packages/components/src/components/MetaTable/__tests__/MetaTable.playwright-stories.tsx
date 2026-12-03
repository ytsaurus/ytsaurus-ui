import {MetaTable} from '../MetaTable';
import {
    metaTableStoryConfigs,
    metaTableStoryFrameStyle,
    metaTableVisualCaseOrder,
} from '../metaTableStorySetup';

export function Variants({example}: {example: (typeof metaTableVisualCaseOrder)[number]}) {
    return (
        <div style={metaTableStoryFrameStyle}>
            <MetaTable {...metaTableStoryConfigs[example]} />
        </div>
    );
}
