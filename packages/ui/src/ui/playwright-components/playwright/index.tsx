// Register the suggestion service before modules that initialize Monaco's standalone services.
import 'monaco-editor/editor/contrib/suggest/browser/suggestMemory';
import '@gravity-ui/uikit/styles/fonts.css';
import '@gravity-ui/uikit/styles/styles.css';

import React from 'react';
import {MemoryRouter} from 'react-router';
import {Provider} from 'react-redux';
import {combineReducers, configureStore} from '@reduxjs/toolkit';
import {beforeMount} from '@playwright/experimental-ct-react/hooks';
import {ThemeProvider, configure} from '@gravity-ui/uikit';

// @ts-expect-error
import yt from '@ytsaurus/javascript-wrapper/lib/yt';

import {configureUIFactory} from '../../UIFactory';
import {appReducers} from '../../store/reducers/index.main';
import {rootApi} from '../../store/api';
import {defaultUIFactory} from '../../UIFactory/default-ui-factory';
import {AppThemeFont} from '../../containers/App/AppThemeFont';
import ModalErrors from '../../containers/ModalErrors/ModalErrors';
import {registerPlugins} from '../../pages/dashboard2/Dashboard/utils/registerPlugins';

import '../../appearance';
import '../../common/hammer';

import '../../legacy-styles/legacy.scss';
import '../../styles/redefinitions/redefinitions.scss';
import '../../containers/App/App.scss';

// Vite must bundle Monaco's worker entry points with their module dependencies.
globalThis.MonacoEnvironment = {
    getWorker(_id, label) {
        if (label === 'json') {
            return new Worker(
                new URL('monaco-editor/language/json/json.worker.js', import.meta.url),
                {
                    type: 'module',
                },
            );
        }
        return new Worker(new URL('monaco-editor/editor/editor.worker.js', import.meta.url), {
            type: 'module',
        });
    },
};

beforeMount(async ({App}) => {
    configure({lang: 'en'});
    configureUIFactory(defaultUIFactory);
    yt.setup.setGlobalOption('proxy', 'test-cluster.yt.my-domain.com');

    const store = configureStore({
        reducer: combineReducers(appReducers),
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({serializableCheck: false}).concat(rootApi.middleware),
        devTools: process.env.NODE_ENV !== 'production',
    });
    // Legacy consumers read the same store directly from window.
    Object.assign(window, {store});
    registerPlugins();

    return (
        <React.StrictMode>
            <Provider store={store}>
                <MemoryRouter initialEntries={['/']}>
                    <ThemeProvider>
                        {/* ignore theme prop error, applying theme inside mountFixture.tsx */}
                        {/* @ts-ignore */}
                        <AppThemeFont>
                            <ModalErrors />
                            <App />
                        </AppThemeFont>
                    </ThemeProvider>
                </MemoryRouter>
            </Provider>
        </React.StrictMode>
    );
});
