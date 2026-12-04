import React, {Component} from 'react';
import PropTypes from 'prop-types';
import cn from 'bem-cn-lite';

import i18n from './i18n';

import {MetaTable} from '@ytsaurus/components';
import {
    TemplateCommand,
    TemplateEnvironment,
    TemplateFiles,
    TemplateLayerPaths,
    TemplateLivePreivew,
    TemplateTransferTask,
} from '../../../../../../components/MetaTable/templates/OperationTemplate';
import CollapsibleTable from '../../../../../../components/CollapsibleTable/CollapsibleTable';
import {Yson} from '../../../../../../components/Yson/Yson';
import {Description} from '../Description';

import {
    inputTableProps,
    outputTableProps,
    stderrTableProps,
} from '../../../../../../utils/operations/tabs/details/specification/specificationTablesProps';
import {
    filterVisibleItems,
    prepareVisibleItems,
} from '../../../../../../utils/operations/tabs/details/specification/specification';
import format from '../../../../../../common/hammer/format';

import './Specification.scss';

const headingBlock = cn('elements-heading');
const specificationBlock = cn('specification');

const scriptProps = PropTypes.shape({
    type: PropTypes.string.isRequired,
    caption: PropTypes.string,
    command: PropTypes.string,
    className: PropTypes.string,
    jobCount: PropTypes.number,
    files: PropTypes.arrayOf(
        PropTypes.shape({
            path: PropTypes.string,
            name: PropTypes.string,
            executable: PropTypes.bool,
        }),
    ),
    environment: PropTypes.arrayOf(
        PropTypes.shape({
            name: PropTypes.string,
            value: PropTypes.string,
        }),
    ),
});
export const specificationProps = PropTypes.shape({
    description: PropTypes.object,
    transferTask: PropTypes.shape({
        id: PropTypes.string.isRequired,
        url: PropTypes.string,
    }),
    mode: PropTypes.string,
    remote: PropTypes.shape({
        cluster: PropTypes.string.isRequired,
        network: PropTypes.string,
    }),
    startedBy: PropTypes.shape({
        command: PropTypes.arrayOf(PropTypes.string).isRequired,
        fields: PropTypes.arrayOf(PropTypes.object).isRequired,
    }),
    intermediate: PropTypes.shape({
        supported: PropTypes.bool.isRequired,
        path: PropTypes.string,
        transaction: PropTypes.string,
    }),
    mapper: scriptProps,
    reducer: scriptProps,
    reduceCombiner: scriptProps,
    tasks: PropTypes.arrayOf(scriptProps),
});

export default class Specification extends Component {
    static propTypes = {
        specification: specificationProps.isRequired,
        cluster: PropTypes.string.isRequired,
    };

    renderTransferTask({id, url, mode}) {
        return (
            <MetaTable
                legacyGroupSpacing
                className={specificationBlock('meta')}
                items={[
                    {
                        key: i18n('field_mode'),
                        value: mode,
                        visible: Boolean(mode),
                    },
                    {
                        key: i18n('field_transfer-task'),
                        value: <TemplateTransferTask id={id} url={url} />,
                        visible: Boolean(id || url),
                    },
                ]}
            />
        );
    }

    renderRemote({cluster, network}) {
        return (
            <div className={specificationBlock('remote')}>
                <div className={headingBlock({size: 's'})}>{i18n('title_remote')}</div>

                <MetaTable
                    legacyGroupSpacing
                    items={[
                        {key: i18n('field_cluster'), value: cluster},
                        {key: i18n('field_network'), value: network},
                    ]}
                />
            </div>
        );
    }

    renderStartedBy({fields = [], command}) {
        const items = fields.map((field) => ({
            key: field.name,
            value: typeof field.value === 'object' ? <Yson value={field.value} /> : field.value,
        }));

        items.push({
            key: i18n('field_command'),
            value: <TemplateCommand value={command} lineCount={5} />,
            visible: Boolean(command?.length),
        });

        return (
            <div className={specificationBlock('started-by')}>
                <div className={headingBlock({size: 's'})}>{i18n('title_started-by')}</div>

                <MetaTable legacyGroupSpacing items={items} />
            </div>
        );
    }

    renderScript({
        type,
        caption,
        className,
        jobCount,
        environment,
        files,
        command,
        layerPaths,
        cpu_limit,
        gpu_limit,
        memory_limit,
    }) {
        const {cluster} = this.props;

        return (
            <div className={specificationBlock('mapper')} key={`${type}/${caption}/${className}`}>
                <div className={headingBlock({size: 's'})}>
                    {format['ReadableField'](caption || type)}
                </div>

                <MetaTable
                    legacyGroupSpacing
                    items={[
                        {
                            key: i18n('field_cpu-limit'),
                            value: `${format.NumberSmart(cpu_limit)} CPU`,
                            visible: Boolean(cpu_limit),
                        },
                        {
                            key: i18n('field_gpu-limit'),
                            value: `${format.NumberSmart(gpu_limit)} GPU`,
                            visible: Boolean(gpu_limit),
                        },
                        {
                            key: i18n('field_memory-limit'),
                            value: `${format.Bytes(memory_limit)} RAM`,
                            visible: Boolean(memory_limit),
                        },
                        {
                            key: i18n('field_class-name'),
                            value: className,
                            visible: Boolean(className),
                        },
                        {
                            key: i18n('field_job-count'),
                            value: jobCount,
                            visible: Boolean(jobCount),
                        },
                        {
                            key: i18n('field_environment'),
                            value: <TemplateEnvironment environments={environment} />,
                            visible: environment.length > 0,
                        },
                        {
                            key: i18n('field_files'),
                            value: <TemplateFiles files={files} cluster={cluster} />,
                            visible: files.length > 0,
                        },
                        {
                            key: i18n('field_command'),
                            value: <TemplateCommand value={command} lineCount={5} />,
                            visible: Boolean(command),
                        },
                        {
                            key: i18n('field_layer-paths'),
                            value: <TemplateLayerPaths paths={layerPaths} cluster={cluster} />,
                            visible: Boolean(layerPaths),
                        },
                    ]}
                />
            </div>
        );
    }

    renderIO(type, items, tableProps, heading = type) {
        return (
            <CollapsibleTable
                {...tableProps}
                prepareVisibleItems={prepareVisibleItems}
                filterVisibleItems={filterVisibleItems}
                className={specificationBlock(type)}
                css={specificationBlock('io')}
                heading={heading}
                items={items}
            />
        );
    }

    renderIntermediate(intermediate, title) {
        const {cluster} = this.props;

        return (
            <div className={specificationBlock('intermediate')}>
                <div className={headingBlock({size: 's'})}>{title}</div>

                <TemplateLivePreivew {...intermediate} cluster={cluster} />
            </div>
        );
    }

    renderTasks(tasks = []) {
        return tasks.map((task) => task && this.renderScript(task));
    }

    renderDescription(description) {
        return (
            <div className={specificationBlock('description')}>
                <div className={headingBlock({size: 's'})}>{i18n('title_description')}</div>

                <Description description={description} />
            </div>
        );
    }

    render() {
        const {
            description,
            mode,
            transferTask,
            remote,
            startedBy,
            mapper,
            reducer,
            reduceCombiner,
            input,
            intermediate,
            output,
            stderr,
            tasks,
            coredumps,
        } = this.props.specification;

        return (
            <div className={specificationBlock()}>
                {description && this.renderDescription(description)}
                {(transferTask || mode) && this.renderTransferTask({...transferTask, mode})}

                {remote && this.renderRemote(remote)}
                {startedBy && this.renderStartedBy(startedBy)}

                {input?.length > 0 &&
                    this.renderIO('input', input, inputTableProps, i18n('title_input'))}
                {intermediate && this.renderIntermediate(intermediate, i18n('title_intermediate'))}
                {output?.length > 0 &&
                    this.renderIO('output', output, outputTableProps, i18n('title_output'))}
                {stderr?.length > 0 && this.renderIO('stderr', stderr, stderrTableProps)}
                {coredumps?.length > 0 && this.renderIO('core', coredumps, stderrTableProps)}

                {mapper && this.renderScript(mapper)}
                {reducer && this.renderScript(reducer)}
                {reduceCombiner && this.renderScript(reduceCombiner)}

                {tasks && this.renderTasks(tasks)}
            </div>
        );
    }
}
