import {QueryEngine} from '../../../../../shared/constants/engines';

export const makePathByQueryEngine = ({
    path,
    cluster,
    engine,
}: {
    path: string;
    cluster: string;
    engine: QueryEngine;
}) => {
    if (!path || path === '/') return cluster;

    switch (engine) {
        case QueryEngine.YQL:
            return cluster + '.`' + path + '`';
        case QueryEngine.YT_QL:
            return '`' + path + '`';
        case QueryEngine.CHYT:
            return '`' + path + '`';
        case QueryEngine.FLYT:
            // FLYT has no catalog of YT tables yet: the path goes into the 'path' option of a table
            return path;
        default:
            return 'yt.`ytTable:' + path + '`';
    }
};
