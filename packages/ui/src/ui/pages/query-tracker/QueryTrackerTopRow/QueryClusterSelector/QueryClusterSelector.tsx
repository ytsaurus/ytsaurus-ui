import React, {type FC, type ReactElement} from 'react';
import {useDispatch, useSelector} from '../../../../store/redux-hooks';
import {Select} from '@gravity-ui/uikit';

import {type ClusterConfig} from '../../../../../shared/yt-types';
import {selectQueryTrackerInfoClusters} from '../../../../store/selectors/query-tracker/queryAco';
import {QuerySelector} from '../QuerySelector';
import {QueryClusterItem, type Props as QueryClusterItemProps} from './QueryClusterItem';
import {YT, isMultiClusterInstallation} from '../../../../config/yt-config';
import {
    selectClusterLoading,
    selectQueryDraft,
} from '../../../../store/selectors/query-tracker/query';
import {selectCluster} from '../../../../store/selectors/global/cluster';
import {selectClusterList} from '../../../../store/selectors/slideoutMenu';
import {setQueryCluster} from '../../../../store/actions/query-tracker/query';

type Props = {
    className?: string;
    toolbarLabel?: string;
};

const useQueryClusters = () => {
    const infoClusters = useSelector(selectQueryTrackerInfoClusters);
    const clusters = useSelector(selectClusterList);
    return React.useMemo((): Array<Pick<ClusterConfig, 'id' | 'name' | 'environment'>> => {
        if (!infoClusters?.length) {
            return clusters;
        }

        if (YT.isLocalCluster) {
            return (
                infoClusters?.map((id) => {
                    return {id, name: id, environment: 'localmode'};
                }) ?? []
            );
        }

        const knownClusters = new Set(infoClusters);
        return clusters.filter((item) => {
            return knownClusters.has(item.id);
        });
    }, [clusters, infoClusters]);
};

export const QueryClusterSelector: FC<Props> = ({className, toolbarLabel}) => {
    const dispatch = useDispatch();
    const values = useQueryClusters();
    const loading = useSelector(selectClusterLoading);
    const {settings} = useSelector(selectQueryDraft);
    const cluster = useSelector(selectCluster);
    const isMultiCluster = isMultiClusterInstallation();

    const handleOnChange = (clusterId: string) => {
        dispatch(setQueryCluster(clusterId));
    };

    const value = settings?.cluster ?? (toolbarLabel ? cluster : undefined);
    if (!isMultiCluster) {
        if (!toolbarLabel) return null;

        return (
            <Select
                className={className}
                view="clear"
                label={`${toolbarLabel}:`}
                aria-label={toolbarLabel}
                options={[{value: settings?.cluster ?? cluster}]}
                value={[settings?.cluster ?? cluster]}
                disabled
            />
        );
    }

    return (
        <QuerySelector
            size={toolbarLabel ? 'm' : 'l'}
            view={toolbarLabel ? 'clear' : 'normal'}
            label={toolbarLabel && `${toolbarLabel}:`}
            aria-label={toolbarLabel}
            className={className}
            disabled={loading || (Boolean(toolbarLabel) && !values.length)}
            placeholder="Cluster"
            filterPlaceholder="Search"
            items={values}
            onChange={handleOnChange}
            value={value}
            getOptionHeight={() => 52}
            qa="query-cluster-selector"
            popupWidth={200}
            renderSelectedOption={(option) => {
                if (!option.children) return <></>;

                const {name} = (option.children as ReactElement<QueryClusterItemProps>).props;
                return <>{name}</>;
            }}
        >
            {(items) =>
                items.map(({id, name, environment}) => (
                    <Select.Option key={id} value={id} text={`${name} ${id}`}>
                        <QueryClusterItem id={id} name={name} environment={environment} />
                    </Select.Option>
                ))
            }
        </QuerySelector>
    );
};
