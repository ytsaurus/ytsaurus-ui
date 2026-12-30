import {NoContent} from '../NoContent';

export function Default() {
    return (
        <NoContent
            warning="Nothing here"
            hint="Try changing filters or pick another path."
            padding="regular"
            imageSize={140}
            vertical={false}
        />
    );
}

export function PaddingLarge() {
    return (
        <NoContent
            warning="Nothing here"
            hint="Try changing filters or pick another path."
            padding="large"
            imageSize={140}
            vertical={false}
        />
    );
}

export function Vertical() {
    return (
        <NoContent
            warning="Nothing here"
            hint="Try changing filters or pick another path."
            padding="regular"
            imageSize={140}
            vertical
        />
    );
}
