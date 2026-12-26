import ypath from '../../common/thor/ypath';

export type QueueConsumerRole = 'queue' | 'consumer' | undefined;

type Attributes = {
    type?: string;
    dynamic?: boolean;
    sorted?: boolean;
    schema?: unknown;
    treat_as_queue_consumer?: boolean;
};

export function getQueueConsumerRole(attributes: Attributes): QueueConsumerRole {
    const {type, dynamic, sorted, schema, treat_as_queue_consumer} = attributes;
    if (type === 'queue_consumer') {
        return 'consumer';
    }
    if (type !== 'table' && type !== 'replicated_table' && type !== 'chaos_replicated_table') {
        return undefined;
    }
    if (treat_as_queue_consumer) {
        return 'consumer';
    }
    if (type === 'chaos_replicated_table') {
        return ypath.getValue(schema)?.length > 0 && sorted === false ? 'queue' : undefined;
    }
    return dynamic === true && sorted === false ? 'queue' : undefined;
}
