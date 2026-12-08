import {type CliqueFamily} from '../strawberryControllerApi';

export function makeCliqueUrl({
    cluster,
    family,
    alias,
    tab,
}: {
    cluster: string;
    family: CliqueFamily;
    alias?: string;
    tab?: string;
}) {
    const base = `/${encodeURI(cluster)}/${family}`;
    if (!alias) {
        return base;
    }
    const path = `${base}/${encodeURIComponent(alias)}`;
    return tab ? `${path}/${tab}` : path;
}
