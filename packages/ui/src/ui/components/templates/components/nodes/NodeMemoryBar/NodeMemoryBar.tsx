import React from 'react';
import {Progress} from '@gravity-ui/uikit';

import {useNodeMemoryStack} from '../../../../../hooks/use-node-memory-stack';
import {type Node} from '../../../../../store/reducers/components/nodes/nodes/node';

type NodeMemoryBarProps = {
    node: Node;
};

export const NodeMemoryBar = ({node}: NodeMemoryBarProps) => {
    const stack = useNodeMemoryStack(node.memoryData);

    return <Progress value={node.memoryProgress} text={node.memoryText} stack={stack} />;
};
