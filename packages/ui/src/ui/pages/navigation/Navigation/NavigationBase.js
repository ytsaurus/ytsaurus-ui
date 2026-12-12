import React, {Component, Fragment} from 'react';
import PropTypes from 'prop-types';
import hammer from '../../../common/hammer';
import {getMetrics} from '../../../common/utils/metrics';
import cn from 'bem-cn-lite';

import map_ from 'lodash/map';

import {
    CopyObjectModal,
    CreateDirectoryModal,
    DeleteObjectModal,
    MoveObjectModal,
    RestoreObjectModal,
} from './PathEditorModal';
import ErrorBoundary from '../../../containers/ErrorBoundary/ErrorBoundary';
import ContentViewer from './ContentViewer/ContentViewer';
import {checkContentIsSupported} from './ContentViewer/helpers';
import Tabs from '../../../components/Tabs/Tabs';
import {NavigationError} from './NavigationError';
import {getNotFoundError} from '../../../utils/errors';

import {Tab} from '../../../constants/navigation';
import {NavigationPermissionsNotice} from './NavigationPermissionsNotice';
import AttributesEditor from '../modals/AttributesEditor';
import RemoteCopyModal from '../modals/RemoteCopyModal';
import TableEraseModal from '../modals/TableEraseModal';
import TableSortModal from '../modals/TableMergeSortModal/TableSortModal';
import TableMergeModal from '../modals/TableMergeSortModal/TableMergeModal';
import DynTablesStateModal from '../modals/DynTablesStateModal';
import LinkToModal from '../modals/LinkToModal';
import CreateACOModal from '../modals/CreateACOModal';
import Button from '../../../components/Button/Button';
import Icon from '../../../components/Icon/Icon';
import {CellPreviewModal} from '../../../containers/CellPreviewModal/CellPreviewModal';
import {NavigationDescriptionPanelProvider} from '../NavigationDescription/NavigationDescriptionPanelProvider/NavigationDescriptionPanelProvider';
import {
    NavigationDescriptionButton,
    NavigationDescriptionPreview,
} from '../NavigationDescription/NavigationDescriptionPreview/NavigationDescriptionPreview';
import {OpenQueryButtonsContent} from '../../../containers/OpenQueryButtons/OpenQueryButtons';
import {UpdateAccessLogAvailability} from '../../../pages/navigation/tabs/AccessLog/UpdateAccessLogAvailability/UpdateAccessLogAvailability';

import i18n from './i18n';

const block = cn('navigation');

function renderModals() {
    return (
        <Fragment>
            <RestoreObjectModal />
            <CreateDirectoryModal />
            <MoveObjectModal />
            <CopyObjectModal />
            <DeleteObjectModal />
            <AttributesEditor />
            <TableEraseModal />
            <TableSortModal />
            <TableMergeModal />
            <DynTablesStateModal />
            <LinkToModal />
            <CreateACOModal />
            <RemoteCopyModal />
            <CellPreviewModal />
            <OpenQueryButtonsContent />
        </Fragment>
    );
}

export class NavigationBase extends Component {
    static propTypes = {
        // from connect
        cluster: PropTypes.string.isRequired,
        path: PropTypes.string.isRequired,
        mode: PropTypes.string.isRequired,
        isIdmSupported: PropTypes.bool.isRequired,
        transaction: PropTypes.string,
        parsedPath: PropTypes.object,
        type: PropTypes.string,

        hasError: PropTypes.bool,
        error: PropTypes.shape({
            message: PropTypes.string,
            inner_errors: PropTypes.arrayOf(
                PropTypes.shape({
                    message: PropTypes.string,
                    details: PropTypes.shape({
                        code: PropTypes.number,
                        object_type: PropTypes.string,
                    }),
                }),
            ),
        }),
        loaded: PropTypes.bool,
        loading: PropTypes.bool,

        setMode: PropTypes.func.isRequired,
        updateView: PropTypes.func.isRequired,
        onTransactionChange: PropTypes.func.isRequired,
    };

    componentDidMount() {
        this.props.updateView({trackVisit: true});
        this.updateTitleWithPath();
    }

    componentDidUpdate(prevProps) {
        const {transaction, path, updateView, onTransactionChange} = this.props;
        const {transaction: prevTransaction, path: prevPath} = prevProps;

        const resetNodeState = path !== prevPath;

        if (transaction !== prevTransaction) {
            onTransactionChange({resetNodeState});
        } else if (resetNodeState) {
            updateView({trackVisit: true, resetNodeState});
        }

        if (this.props.parsedPath !== prevProps.parsedPath) {
            this.updateTitleWithPath();
        }
    }

    componentWillUnmount() {
        this.props.updateTitle({path: ''});
    }

    updateTitleWithPath() {
        const {parsedPath, updateTitle} = this.props;
        updateTitle({path: parsedPath ? parsedPath.getKey() : ''});
    }

    get items() {
        const {tabs, setMode} = this.props;

        return tabs.map((item) => {
            if (item.hotkey) {
                return {
                    ...item,
                    hotkey: item.hotkey.map(({keys, tab, scope}) => {
                        return {
                            keys,
                            scope,
                            handler: () => setMode(tab),
                        };
                    }),
                };
            }

            return item;
        });
    }

    onTabChange = (value) => {
        const {setMode} = this.props;
        if (value === Tab.ANNOTATION) {
            getMetrics().countEvent('navigation_description_tab');
        }
        if (value !== Tab.ORIGINATING_QUEUE) {
            setMode(value);
        }
    };

    renderTabs() {
        const {mode, tabSize, hasError, error, loaded} = this.props;
        const showDescriptionButton =
            mode === Tab.CONTENT && (hasError ? !getNotFoundError(error.details) : loaded);
        const items = map_(this.items, (item) => ({
            ...item,
            text: item.text || hammer.format['ReadableField'](item.value),
            show: true,
        }));

        return (
            <Tabs
                onTabChange={this.onTabChange}
                active={mode}
                items={items}
                underline
                size={tabSize}
                rightContent={
                    <div className={block('tab-actions')}>
                        {showDescriptionButton && <NavigationDescriptionButton />}
                        {this.renderEditButton()}
                    </div>
                }
            />
        );
    }

    renderEditButton() {
        return (
            <Button size="m" title={i18n('action_edit-metadata')} onClick={this.onEditButtonClick}>
                <Icon awesome={'pencil'} size={13} />
                {i18n('action_edit-metadata')}
            </Button>
        );
    }

    onEditButtonClick = () => {
        const {path, showNavigationAttributesEditor} = this.props;
        showNavigationAttributesEditor([path]);
    };

    renderPlaceholder() {
        const {type = 'unknown', mode, loading} = this.props;

        if (type === 'unknown' && loading) {
            return null;
        }

        return (
            <div className="navigation__warning elements-message elements-message_theme_warning">
                {mode === Tab.CONTENT ? (
                    <p className="elements-message__paragraph">
                        {i18n('alert_node-type-not-supported', {type})}
                    </p>
                ) : (
                    <p className="elements-message__paragraph">
                        {i18n('alert_node-attribute-not-supported', {mode})}
                    </p>
                )}
            </div>
        );
    }

    renderView() {
        const {type, mode} = this.props;
        if (checkContentIsSupported(type, mode)) {
            return <ContentViewer type={type} mode={mode} />;
        }

        return this.renderPlaceholder();
    }

    renderError() {
        const {
            error: {message, details},
            cluster,
            path,
            mode,
            type,
        } = this.props;

        return (
            <>
                {mode === Tab.CONTENT && type === 'map_node' && !getNotFoundError(details) && (
                    <div className={block('viewer', {mode})}>
                        <NavigationDescriptionPreview />
                    </div>
                )}
                <NavigationError
                    cluster={cluster}
                    path={path}
                    details={details}
                    message={message}
                />
            </>
        );
    }

    render() {
        const {loaded, hasError, mode, error} = this.props;
        const showDescription =
            mode === Tab.ANNOTATION && !(hasError && getNotFoundError(error.details));

        return (
            <ErrorBoundary>
                <NavigationDescriptionPanelProvider>
                    <UpdateAccessLogAvailability />
                    <div className={block({error: hasError, mode}, 'elements-main-section')}>
                        <div className={block('header')}>
                            <NavigationPermissionsNotice />

                            <div className={block('tabs')}>{this.renderTabs()}</div>
                        </div>

                        <div className={block('main')}>
                            {(loaded || showDescription) && this.renderView()}
                        </div>
                        {hasError && !showDescription && this.renderError()}

                        {renderModals()}
                    </div>
                </NavigationDescriptionPanelProvider>
            </ErrorBoundary>
        );
    }
}
