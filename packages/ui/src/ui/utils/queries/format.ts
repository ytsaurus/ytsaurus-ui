import unipika from '../../common/thor/unipika';
import {type TypeArray} from '@ytsaurus/components';
import {type UnipikaSettings} from '../../components/Yson/StructuredYson/StructuredYsonTypes';
import i18n from './i18n';

const defaultSettings: UnipikaSettings = {
    escapeWhitespace: false,
    decodeUTF8: false,
    binaryAsHex: true,
    escapeYQLStrings: true,
    omitStructNull: true,
    maxListSize: 50,
    maxStringSize: undefined,
    treatValAsData: true,
};

export function convert(
    value: unknown,
    dataType: TypeArray,
    settings: UnipikaSettings,
    flags?: {incomplete: boolean},
): {$type: string; $value: any; $tag?: any} {
    try {
        return unipika.converters.yql([value, dataType], settings, flags);
    } catch (error) {
        // eslint-disable-next-line no-console
        console.log(error);
        let valueStr: string;
        try {
            valueStr = JSON.stringify(value);
        } catch {
            valueStr = String(value);
        }
        return unipika.format(
            {$value: i18n('alert_convert-value-error', {valueStr}), $type: 'yql.string'},
            settings,
        );
    }
}

export function formatResults(
    value: {$type: string; $value: unknown; $tag?: unknown},
    settings: UnipikaSettings = defaultSettings,
) {
    try {
        return unipika.format(value, settings);
    } catch (error) {
        let valueStr: string;
        try {
            valueStr = JSON.stringify(value);
        } catch {
            valueStr = String(value);
        }
        return unipika.format(
            {$value: i18n('alert_format-value-error', {valueStr}), $type: 'yql.string'},
            settings,
        );
    }
}

export const maxFormattedLength = 10000;

export function prepareFormattedValue(
    value: unknown,
    type: TypeArray,
    settings: UnipikaSettings = defaultSettings,
) {
    const flags: {incomplete: boolean} = {incomplete: false};
    const convertedValue = convert(value, type, settings, flags);
    const tag = convertedValue.$tag;

    let fullValue = convertedValue;
    if (settings?.maxStringSize) {
        fullValue = convert(
            value,
            type,
            {
                ...settings,
                maxStringSize: undefined,
            },
            flags,
        );
    }

    let $rawValue = '';
    let formatValue = true;
    if (fullValue.$type === 'yql.tagged' && fullValue.$tag === 'url') {
        const node = fullValue.$value;
        if (node.$type === 'tag_value') {
            $rawValue = node.$value.text || node.$value.href;
        } else if (typeof node.$value === 'string') {
            $rawValue = node.$value;
        }
    } else {
        $rawValue = formatResults(fullValue, {
            ...settings,
            asHTML: false,
            maxStringSize: undefined,
        });
        formatValue = $rawValue.length < maxFormattedLength || isMediaTag(fullValue.$tag);
    }

    const $formattedValue = formatValue
        ? formatResults(convertedValue, settings)
        : i18n('value_escaped');
    let $fullFormattedValue = '';
    if (convertedValue === fullValue) {
        $fullFormattedValue = $formattedValue;
    } else if (formatValue) {
        $fullFormattedValue = formatResults(fullValue, {...settings, maxStringSize: undefined});
    }
    return {
        ...fullValue,
        wireValue: value,
        wireType: type,
        $formattedValue,
        $fullFormattedValue,
        $rawValue,
        $incomplete: flags.incomplete,
        $tagValue: tag,
    };
}

function isMediaTag(tag?: string) {
    if ('string' !== typeof tag) {
        return false;
    }

    return tag.startsWith('audio/') || tag.startsWith('video/') || tag.startsWith('image/');
}
