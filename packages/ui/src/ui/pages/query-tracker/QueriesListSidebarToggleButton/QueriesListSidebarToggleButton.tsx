import React from 'react';
import {Button, type ButtonProps} from '@gravity-ui/uikit';
import Icon from '../../../components/Icon/Icon';
import {useQueriesListSidebarToggle} from '../hooks/QueriesList';
import i18n from './i18n';

type Props = Pick<ButtonProps, 'size' | 'view'>;

export function QueriesListSidebarToggleButton({size = 'l', view = 'outlined'}: Props) {
    const {isQueriesListSidebarVisible, toggleQueriesListSideBarToggle} =
        useQueriesListSidebarToggle();

    return (
        <Button
            view={view}
            size={size}
            title={
                isQueriesListSidebarVisible
                    ? i18n('context_hide-queries-list')
                    : i18n('context_show-queries-list')
            }
            onClick={toggleQueriesListSideBarToggle}
        >
            <Icon awesome="layout-side-content" size={16} />
        </Button>
    );
}
