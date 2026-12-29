import {type WithAttrs} from '../../cypress-attributes';
import {
    type BundleCellPeer,
    type BundleHealth,
} from '../../../store/reducers/tablet_cell_bundles/types';
import {type BundleControllerConfig} from '../../../store/reducers/tablet_cell_bundles';

export type TabletCellResponse = WithAttrs<{
    id: string;
    tablet_cell_bundle: string;
    peers?: BundleCellPeer[];
    status?: {health: BundleHealth};
    total_statistics?: {
        uncompressed_data_size: number;
        compressed_data_size: number;
        tablet_count: number;
        memory_size: number;
    };
}>;

type BundleResources = {
    tablet_count?: number;
    tablet_static_memory?: number;
};

export type TabletBundleResponse = WithAttrs<{
    nodes?: string[];
    health?: BundleHealth;
    resource_usage?: BundleResources;
    resource_limits?: BundleResources;
    options?: {changelog_account?: string; snapshot_account?: string};
    node_tag_filter?: string;
    bundle_controller_target_config?: BundleControllerConfig;
    enable_bundle_controller?: boolean;
    abc?: {id: number; slug?: string};
    folder_id?: string;
    zone?: string;
}>;
