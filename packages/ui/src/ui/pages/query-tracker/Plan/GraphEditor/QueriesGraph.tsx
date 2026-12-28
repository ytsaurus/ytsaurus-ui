import React, {type FC, useCallback, useState} from 'react';
import {Loader} from '@gravity-ui/uikit';
import {YTGraph, useGraphScale, useYTGraphConfig} from '../../../../components/YTGraph';
import {type ProcessedGraph} from '../utils';
import {QueriesCanvasBlock, type QueriesNodeBlock} from './QueriesNodeBlock';
import {DetailBlock} from './DetailBlock';
import {useQueriesGraphLayout} from './helpers/useQueriesGraphLayout';
import {QueriesNodeConnection} from './QueriesNodeConnection';
import {PathPopup} from './DetailBlock/PathPopup';
import {getPlanTableLink} from '../services/tables';
import {OperationType} from './enums';
import {useSelector} from '../../../../store/redux-hooks';
import {selectSettingsQueryTrackerGraphAutoCenter} from '../../../../store/selectors/settings/settings-ts';
import {checkControlCommandKey} from '../../../../utils/keyboard';
import {openInNewTab} from '../../../../utils/utils';
import cn from 'bem-cn-lite';
import './QueriesGraph.scss';

const block = cn('yq-queries-graph');

type Props = {
    processedGraph: ProcessedGraph;
    operationIdToCluster?: ReadonlyMap<string, string>;
};

const Graph: FC<Props> = ({processedGraph, operationIdToCluster}) => {
    const {scale, setScale} = useGraphScale();
    const {config, isBlock} = useYTGraphConfig<QueriesNodeBlock>(
        {
            block: QueriesCanvasBlock,
        },
        {connection: QueriesNodeConnection},
    );

    const [loading, setLoading] = useState(true);
    const autoCenter = useSelector(selectSettingsQueryTrackerGraphAutoCenter);

    const {data, isLoading} = useQueriesGraphLayout(processedGraph, scale, operationIdToCluster);

    const handleBlockClick = useCallback((node: QueriesNodeBlock, event: Event) => {
        if (node.meta.operationType === OperationType.Table) {
            const link = getPlanTableLink(node.meta.tablePath);
            if (link) {
                openInNewTab(link.url);
            }
            return;
        }

        const {operationUrl: url} = node.meta;
        if (!url) return;

        if (checkControlCommandKey(event as MouseEvent)) {
            openInNewTab(url);
        } else {
            window.location.href = url;
        }
    }, []);

    React.useEffect(() => {
        if (!isLoading) {
            setLoading(false);
        }
    }, [isLoading]);

    return loading ? (
        <Loader />
    ) : (
        <YTGraph
            className={block()}
            isBlock={isBlock}
            config={config}
            setScale={setScale}
            renderPopup={renderPopup}
            toolbox
            zoomOnScroll
            autoCenter={autoCenter}
            onBlockClick={handleBlockClick}
            data={data}
        />
    );
};

function renderPopup(props: {data: QueriesNodeBlock}) {
    const type = props.data.meta.operationType;

    if (type === OperationType.Table) {
        return <PathPopup tablePath={props.data.meta.tablePath} />;
    }

    if (type === OperationType.Read) {
        return null;
    }

    return <DetailBlock {...props} />;
}

export default Graph;
