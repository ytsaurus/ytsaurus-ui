import {useState} from 'react';
import {useSelector} from '../../../store/redux-hooks';
import {selectIsQueryTextDirty} from '../../../store/selectors/query-tracker/query';

export function useNewQueryPrompt(onCreate: () => void) {
    const isDirty = useSelector(selectIsQueryTextDirty);
    const [visible, setVisible] = useState(false);

    const requestNewQuery = () => {
        if (isDirty) {
            setVisible(true);
            return;
        }

        onCreate();
    };

    return {
        requestNewQuery,
        promptProps: {
            visible,
            cancel: () => setVisible(false),
            confirm: () => {
                onCreate();
                setVisible(false);
            },
        },
    };
}
