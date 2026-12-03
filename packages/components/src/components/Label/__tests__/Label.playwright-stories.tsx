import {Label} from '../Label';
import {LabelOnOff} from '../LabelOnOff';

export function Default() {
    return (
        <Label
            text="Label text"
            theme="default"
            type="block"
            capitalize={false}
            hideTitle={false}
        />
    );
}

export function Success() {
    return (
        <Label
            text="Label text"
            theme="success"
            type="block"
            capitalize={false}
            hideTitle={false}
        />
    );
}

export function Warning() {
    return (
        <Label
            text="Label text"
            theme="warning"
            type="block"
            capitalize={false}
            hideTitle={false}
        />
    );
}

export function Danger() {
    return (
        <Label text="Label text" theme="danger" type="block" capitalize={false} hideTitle={false} />
    );
}

export function Error() {
    return (
        <Label text="Label text" theme="error" type="block" capitalize={false} hideTitle={false} />
    );
}

export function Info() {
    return (
        <Label text="Label text" theme="info" type="block" capitalize={false} hideTitle={false} />
    );
}

export function Complementary() {
    return (
        <Label
            text="Label text"
            theme="complementary"
            type="block"
            capitalize={false}
            hideTitle={false}
        />
    );
}

export function Misc() {
    return (
        <Label text="Label text" theme="misc" type="block" capitalize={false} hideTitle={false} />
    );
}

export function On() {
    return <LabelOnOff value />;
}

export function Off() {
    return <LabelOnOff value={false} />;
}

export function NoValue() {
    return <LabelOnOff />;
}
