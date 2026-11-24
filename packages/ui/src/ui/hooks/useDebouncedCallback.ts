import debounce_ from 'lodash/debounce';
import {useEffect, useLayoutEffect, useRef, useState} from 'react';

export function useDebouncedCallback<Args extends unknown[], Result>(
    callback: (...args: Args) => Result,
    delay: number,
) {
    const callbackRef = useRef(callback);

    useLayoutEffect(() => {
        callbackRef.current = callback;
    }, [callback]);

    const [debouncedCallback] = useState(() =>
        debounce_((...args: Args) => callbackRef.current(...args), delay),
    );

    useEffect(() => {
        return () => debouncedCallback.cancel();
    }, [debouncedCallback]);

    return debouncedCallback;
}
