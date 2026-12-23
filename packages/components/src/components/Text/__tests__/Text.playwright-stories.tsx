import {type ReactElement} from 'react';
import {
    Bold,
    Escaped,
    NoWrap,
    Secondary,
    SecondaryBold,
    Warning,
    WarningLight,
    YTText,
} from '../Text';
import {
    type TextVisualCase,
    type TextVisualComponentName,
    textStoryFrameStyle,
} from '../textStorySetup';

const renderTextCase = <ComponentName extends TextVisualComponentName>(
    componentName: ComponentName,
    visualCase: TextVisualCase<ComponentName>,
): ReactElement => {
    switch (componentName) {
        case 'YTText': {
            const {props} = visualCase as TextVisualCase<'YTText'>;

            return <YTText {...props} />;
        }

        case 'Secondary': {
            const props = visualCase as TextVisualCase<'Secondary'>;

            return <Secondary {...props} />;
        }

        case 'Bold': {
            const {children} = visualCase as TextVisualCase<'Bold'>;

            return <Bold>{children}</Bold>;
        }

        case 'SecondaryBold': {
            const {children} = visualCase as TextVisualCase<'SecondaryBold'>;

            return <SecondaryBold>{children}</SecondaryBold>;
        }

        case 'Warning': {
            const {children} = visualCase as TextVisualCase<'Warning'>;

            return <Warning>{children}</Warning>;
        }

        case 'WarningLight': {
            const {children} = visualCase as TextVisualCase<'WarningLight'>;

            return <WarningLight>{children}</WarningLight>;
        }

        case 'NoWrap': {
            const {children} = visualCase as TextVisualCase<'NoWrap'>;

            return <NoWrap>{children}</NoWrap>;
        }

        case 'Escaped': {
            const {text} = visualCase as TextVisualCase<'Escaped'>;

            return <Escaped text={text} />;
        }

        default:
            throw new Error(`Unknown text component: ${componentName}`);
    }
};

export function Variants({
    componentName,
    caseData,
    innerStyle,
}: {
    componentName: TextVisualComponentName;
    caseData: TextVisualCase<TextVisualComponentName>;
    innerStyle?: import('react').CSSProperties;
}) {
    return (
        <div style={{...textStoryFrameStyle, ...innerStyle}}>
            {renderTextCase(componentName, caseData)}
        </div>
    );
}
