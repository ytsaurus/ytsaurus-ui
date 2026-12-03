import type {VcsItem} from '@gravity-ui/querieskit';
import type {DirectoryItem, FileItem} from '../../../../store/reducers/query-tracker/vcsSlice';
import type {VcsRepository} from '../../../../../shared/vcs';

export function toVcsItem(
    item: DirectoryItem | FileItem,
    path: string,
    repository: VcsRepository | null,
): VcsItem {
    return {
        title: item.name,
        path: `/${path ? path + '/' : ''}${item.name}`,
        kind: item.type === 'directory' ? 'folder' : 'file',
        sourceUrl: repository && 'webUrl' in repository ? repository.webUrl + item.url : item.url,
    };
}

export function toRepositoryPath(path: string) {
    return path.replace(/^\//, '');
}
