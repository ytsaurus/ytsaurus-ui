import type React from 'react';
import {
    type ManageAclFieldsNames,
    type ManageInheritanceFieldNames,
} from '../../containers/ACL/ManageAcl/ManageAcl';
import {type RequestPermissionsFieldsNames} from '../../containers/ACL/RequestPermissions/RequestPermissions';
import {
    deleteAclItemOrSubjectByIndex,
    getCombinedAcl,
    requestPermissions,
    updateAclAttributes,
} from './acl-api';
import {
    type ACLResponsible,
    type AclColumnGroup,
    type AclRowGroup,
    type Group,
    type GroupACL,
    type IdmKindType,
    type PreparedAclData,
    type PreparedAclSubject,
    type Role,
    type SuccessColumnGroupCreate,
    type SuccessRowGroupCreate,
    type UpdateAclParams,
    type UpdateResponse,
} from './acl-types';
import {type PreparedApprover} from '../../store/selectors/acl/acl';

export interface PathAclActionsProps {
    cluster: string;
    path: string;
    nodeType?: string;
    reload: () => void;
}

export interface AclApi {
    renderPathActions?(props: PathAclActionsProps): React.ReactNode;
    isAllowed: boolean;
    groups: {
        allowDelete: boolean;
        allowCreate: boolean;
        allowRename: boolean;
    };

    getAcl(params: GetAclParams): Promise<PreparedAclData>;
    updateAcl(cluster: string, path: string, params: UpdateAclParams): Promise<UpdateResponse>;
    manageAclFields: Array<ManageAclFieldsNames>;
    manageInheritanceFields: Array<ManageInheritanceFieldNames>;

    getGroupAcl?(cluster: string, group: string): Promise<{group: GroupACL; version: string}>;
    updateGroup?(params: UpdateGroupParams): Promise<UpdateResponse>;
    addUserToGroup(params: AdduserToGroupParams): Promise<UpdateResponse>;
    removeUserFromGroup(params: AdduserToGroupParams): Promise<UpdateResponse>;

    getResponsible(params: GetResponsibleParams): Promise<ACLResponsible>;

    requestPermissions(params: RequestPermissionParams): Promise<UpdateResponse>;
    requestPermissionsFields: Array<RequestPermissionsFieldsNames>;
    requestPermissionsFlags?: Record<
        string,
        {
            title: String;
            applyToRequestedRole: (role: Role, value?: boolean) => void;
            renderIcon: (dst: PreparedAclSubject | PreparedApprover) => React.ReactNode;
            help?: React.ReactNode;
            initialValue?: boolean;
        }
    >;

    deleteRole(params: {
        path: string;
        sysPath: string;
        cluster: string;
        roleKey: string;
        itemToDelete: PreparedAclSubject;
        idmKind: IdmKindType;
    }): Promise<UpdateResponse>;

    createRowGroup(
        cluster: string,
        path: string,
        data: Partial<AclRowGroup>,
    ): Promise<SuccessRowGroupCreate>;
    editRowGroup(cluster: string, rowGroup: Partial<AclRowGroup>): Promise<void>;
    deleteRowGroup(cluster: string, id: string): Promise<void>;

    createColumnGroup(
        cluster: string,
        path: string,
        data: Partial<AclColumnGroup>,
    ): Promise<SuccessColumnGroupCreate>;
    editColumnGroup(cluster: string, columnGroupValue: Partial<AclColumnGroup>): Promise<void>;
    deleteColumnGroup(cluster: string, id: string): Promise<void>;

    buttonsTitle?: {
        editAcl?: string;
        editInheritance?: string;
        editColumnsAcl?: string;
        editRowsAcl?: string;
    };

    isAllowedToEditColumnGroups(params: {nodeType?: string}): {
        allowEdit: boolean;
        allowEditNotice?: string;
    };
    isAllowedToEditRowGroups(params: {nodeType?: string}): {
        allowEdit: boolean;
        allowEditNotice?: string;
    };
}

export interface GetAclParams {
    cluster: string;
    path: string;
    sysPath: string;
    kind: IdmKindType;
    poolTree?: string;
}

export interface UpdateGroupParams {
    cluster: string;
    groupName: string;
    version: string;
    groupDiff: Partial<Group>;
    comment?: string;
}

export interface AdduserToGroupParams {
    cluster: string;
    username: string;
    groupname: string;
    comment?: string;
}

export interface GetResponsibleParams {
    cluster: string;
    path: string;
    kind: IdmKindType;
    poolTree?: string;
}

export interface RequestPermissionParams {
    cluster: string;
    path: string;
    sysPath: string;
    roles: Array<Role>;
    roles_grouped: Array<Role>;
    comment: string;
    /*columns, */ kind: IdmKindType;
    poolTree?: string;
    columns?: Array<string>;
}

export const defaultAclApi: AclApi = {
    isAllowed: false,
    groups: {
        allowDelete: true,
        allowCreate: true,
        allowRename: true,
    },

    getAcl: ({sysPath, kind}) => getCombinedAcl({sysPath, kind}),
    updateAcl: (...args) => updateAclAttributes(...args),
    manageAclFields: [],
    manageInheritanceFields: ['inheritAcl', 'inheritAcl_warning'],

    addUserToGroup: () => methodNotSupported('addUserToGroup'),
    removeUserFromGroup: () => methodNotSupported('removeUserFromGroup'),

    getResponsible: () => methodNotSupported('getResponsible'),

    requestPermissions: (params) => requestPermissions(params),
    requestPermissionsFields: [
        'cluster',
        'path',
        'permissions',
        'readColumns',
        'read_row_access_predicate',
        'inheritance_mode',
        'subjects',
    ],

    deleteRole: ({sysPath, itemToDelete, idmKind}) => {
        return deleteAclItemOrSubjectByIndex({sysPath, itemToDelete, idmKind});
    },

    createColumnGroup: () => methodNotSupported('createColumnGroup'),
    editColumnGroup: () => methodNotSupported('editColumnGroup'),
    deleteColumnGroup: () => methodNotSupported('deleteColumnGroup'),

    createRowGroup: () => methodNotSupported('createRowGroup'),
    editRowGroup: () => methodNotSupported('editRowGroup'),
    deleteRowGroup: () => methodNotSupported('deleteRowGroup'),

    isAllowedToEditColumnGroups({nodeType}) {
        return {allowEdit: nodeType === 'map_node' || nodeType === 'table'};
    },

    isAllowedToEditRowGroups({nodeType}) {
        return {allowEdit: nodeType === 'map_node' || nodeType === 'table'};
    },
};

function methodNotSupported(method: string) {
    return Promise.reject(new Error(`"${method}" method is not supported`));
}
