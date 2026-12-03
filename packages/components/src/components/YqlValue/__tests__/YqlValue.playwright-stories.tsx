import {YqlValue} from '../YqlValue';
import {yqlValueStoryBaseArgs, yqlValueStoryFrameStyle} from '../yqlValueStorySetup';

export function Variants({merged}: {merged: typeof yqlValueStoryBaseArgs}) {
    return (
        <div style={yqlValueStoryFrameStyle}>
            <YqlValue
                value={merged.value}
                type={merged.type}
                settings={merged.settings}
                inline={merged.inline}
            />
        </div>
    );
}
