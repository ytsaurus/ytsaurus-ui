import {Tooltip} from '../Tooltip';

export function Default() {
    return (
        <Tooltip
            content="Simple text"
            placement="right"
            openDelay={400}
            closeDelay={400}
            disabled={false}
            useFlex={false}
            ellipsis={false}
        >
            Hover me
        </Tooltip>
    );
}
