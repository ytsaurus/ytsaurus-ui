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
    const base = `/${cluster}/${family}`;
    if (alias === undefined) {
        return base;
    }
    const path = `${base}/${alias}`;
    return tab ? `${path}/${tab}` : path;
}
