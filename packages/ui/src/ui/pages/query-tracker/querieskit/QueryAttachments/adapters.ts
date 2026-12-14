import type {AttachItem} from '@gravity-ui/querieskit/modules/Attachments';

import type {QueryFile} from '../../../../types/query-tracker/api';

export type QueryAttachment = AttachItem & {content: string};

export function toAttachment({id, name, content, type}: QueryFile): QueryAttachment {
    if (type === 'url') {
        return {id, name, content: '', link: content};
    }

    return {id, name, content};
}

export function toQueryFile({id, name, content, link}: QueryAttachment): QueryFile {
    if (link !== undefined) {
        return {id, name, type: 'url', content: link};
    }

    return {id, name, type: 'raw_inline_data', content};
}
