import {setHoverDelegateFactory} from 'monaco-editor/base/browser/ui/hover/hoverDelegateFactory';
import {StandaloneServices} from 'monaco-editor/editor/standalone/browser/standaloneServices';
import {WorkbenchHoverDelegate} from 'monaco-editor/platform/hover/browser/hover';
import {IInstantiationService} from 'monaco-editor/platform/instantiation/common/instantiation';

export function restoreMonacoHoverDelegate() {
    // Monaco 0.56 binds this global factory to the last diff editor's disposable service.
    const service = StandaloneServices.get(IInstantiationService);
    setHoverDelegateFactory((placement, instantHover) =>
        service.createInstance(WorkbenchHoverDelegate, placement, {instantHover}, {}),
    );
}
