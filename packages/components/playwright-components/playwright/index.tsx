import '@gravity-ui/uikit/styles/styles.css';
import '@gravity-ui/unipika/dist/unipika.css';
import '@gravity-ui/illustrations/styles/styles.scss';

import {type CSSProperties} from 'react';
import {flushSync} from 'react-dom';
import {createRoot} from 'react-dom/client';
import {loadStory} from './stories';
import {ThemeProvider, configure} from '@gravity-ui/uikit';

import '../../theme-default/theme-default.scss';

configure({lang: 'en'});

const container = document.getElementById('root');
if (!container) {
    throw new Error('Component gallery root is missing');
}
const root = createRoot(container);
declare global {
    interface Window {
        mount(params: {
            story: string;
            props?: {
                props?: Record<string, unknown>;
                width?: number | string;
                rootStyle?: CSSProperties;
            };
        }): Promise<void>;
        unmount(): void;
    }
}
window.mount = async ({story, props: {props, width, rootStyle} = {}}) => {
    const Story = await loadStory(story);
    flushSync(() =>
        root.render(
            <ThemeProvider>
                <div className="yt-components-root">
                    <div
                        className="playwright-wrapper-test"
                        style={{
                            padding: 20,
                            boxSizing: width ? 'content-box' : undefined,
                            width: width ?? 'fit-content',
                            height: 'fit-content',
                            ...rootStyle,
                        }}
                    >
                        <style>
                            {'.g-button, .g-button::after { transform: scale(1) !important; }'}
                        </style>
                        <Story {...props} />
                    </div>
                </div>
            </ThemeProvider>,
        ),
    );
};
window.unmount = () => {
    flushSync(() => root.render(null));
};
