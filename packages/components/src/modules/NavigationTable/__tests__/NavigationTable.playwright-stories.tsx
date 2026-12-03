import {NavigationTableVisualFixture} from './NavigationTableVisualFixture';

export function empty() {
    return <NavigationTableVisualFixture empty />;
}

export function Variants({
    initialActiveTab,
    withExtraColumns,
}: Pick<
    import('react').ComponentProps<typeof NavigationTableVisualFixture>,
    'initialActiveTab' | 'withExtraColumns'
>) {
    return (
        <NavigationTableVisualFixture
            initialActiveTab={initialActiveTab}
            withExtraColumns={withExtraColumns}
        />
    );
}

export function FrozenYsonKey() {
    return <NavigationTableVisualFixture initialActiveTab="preview" withFrozenYsonKey />;
}
