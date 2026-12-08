import createActionTypes from './utils';

export const CLIQUE_LIST = createActionTypes('CLIQUE_LIST');

export const CLIQUE_DETAILS = createActionTypes('CLIQUE_DETAILS');

export const CLIQUE_LIST_FILTERS = 'CLIQUE_LIST_FILTERS';

export const CliquePageTab = {
    MONITORING: 'monitoring',
    SPECLET: 'speclet',
    ACL: 'acl',
    QUERY_LOGS: 'query_logs',
};

export const CLIQUE_OPTIONS = createActionTypes('CLIQUE_OPTIONS');
export const CLIQUE_SPECLET = createActionTypes('CLIQUE_SPECLET');
