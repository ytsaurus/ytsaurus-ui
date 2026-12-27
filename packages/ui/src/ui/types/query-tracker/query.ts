import type {GetQueryTrackerInfoResponse} from '../../../shared/yt-types';
import omit_ from 'lodash/omit';
import {type QueryItem, isSingleProgress} from './api';

export function getQueryDiagnostics(
    query: Pick<QueryItem, 'error' | 'issues'> | undefined,
    info: Pick<GetQueryTrackerInfoResponse, 'supported_features' | 'engines_info'>,
) {
    const {supported_features, engines_info} = info;
    const useIssues = Boolean(
        query?.issues &&
        supported_features?.issues &&
        supported_features.issues_on_proxies &&
        engines_info?.yql?.supported_features?.issues,
    );

    if (!useIssues) {
        return {useIssues, root: query?.error};
    }

    const issues = query?.issues;

    return {useIssues, root: issues?.code === 0 ? undefined : issues};
}

export const cleanupQueryAnnotations = (annotations: QueryItem['annotations']) =>
    omit_(annotations, 'is_tutorial');

export const cleanupQueryForDraft = (query: QueryItem): QueryItem => {
    return {
        ...query,
        annotations: cleanupQueryAnnotations(query.annotations),
    };
};

export const prepareQueryPlanIds = (query: QueryItem, defaultQueryACO: string): QueryItem => {
    if (isSingleProgress(query.progress)) {
        const nodes = query.progress?.yql_plan?.Basic.nodes;
        const links = query.progress?.yql_plan?.Basic.links;
        const operations = query.progress?.yql_plan?.Detailed?.Operations;
        if (nodes) {
            nodes.forEach((node) => {
                node.id = String(node.id);
            });
        }
        if (links) {
            links.forEach((link) => {
                link.source = String(link.source);
                link.target = String(link.target);
            });
        }
        if (operations) {
            operations.forEach((operation) => {
                operation.Id = String(operation.Id);
                if (operation.DependsOn) {
                    operation.DependsOn = operation.DependsOn.map(String);
                }
            });
        }
    }

    if (!query.access_control_objects) {
        query.access_control_objects = [defaultQueryACO];
    }

    return query;
};
