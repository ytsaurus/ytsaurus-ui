import {type ReactElement} from 'react';
import {DataType} from '../DataType';
import {dataTypeStoryExamples, dataTypeStoryFrameStyle} from '../dataTypeStorySetup';

const dataTypeVisualTree = (node: ReactElement) => (
    <div style={dataTypeStoryFrameStyle}>{node}</div>
);

export function Variants({caseId}: {caseId: keyof typeof dataTypeStoryExamples}) {
    return dataTypeVisualTree(<DataType {...dataTypeStoryExamples[caseId]} />);
}
