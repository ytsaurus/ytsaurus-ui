import fromPairs_ from 'lodash/fromPairs';
import isEqual_ from 'lodash/isEqual';
import zip_ from 'lodash/zip';

import {
    DATA_TYPE,
    type DICT_TYPE,
    type DataType,
    type DataTypeList,
    type DataTypeStruct,
    type DataTypeTuple,
    type DataTypeVariant,
    type EMPTY_DICT_TYPE,
    type EMPTY_LIST_TYPE,
    type HISTOGRAM_TYPE,
    LIST_TYPE,
    type NULL_TYPE,
    OPTIONAL_TYPE,
    type PG_TYPE,
    type STREAM_TYPE,
    STRUCT_TYPE,
    type StructType,
    type TAGGED_TYPE,
    TUPLE_TYPE,
    type TypeArray,
    type VARIANT_TYPE,
    type VOID_TYPE,
    isDataTypeNumeric,
} from '@ytsaurus/components';

export type TypeArrayType =
    | typeof STRUCT_TYPE
    | typeof LIST_TYPE
    | typeof STREAM_TYPE
    | typeof TUPLE_TYPE
    | typeof DICT_TYPE
    | typeof DATA_TYPE
    | typeof VARIANT_TYPE
    | typeof OPTIONAL_TYPE
    | typeof TAGGED_TYPE
    | typeof VOID_TYPE
    | typeof NULL_TYPE
    | typeof EMPTY_DICT_TYPE
    | typeof EMPTY_LIST_TYPE
    | typeof HISTOGRAM_TYPE
    | typeof PG_TYPE;

type HistogramContentType = StructType | ['OptionalType', StructType];

export function isHistogramListType(
    field: TypeArray,
): field is [typeof LIST_TYPE, StructType | ['OptionalType', StructType]] {
    if (isListType(field)) {
        return isHistogramType(field[1]);
    }
    return false;
}

function unwrapOptionalType(rawType: TypeArray) {
    let type = rawType;
    while (type[0] === OPTIONAL_TYPE) {
        type = type[1];
    }

    return type;
}

export function isNumericListType(type: TypeArray) {
    const list = unwrapOptionalType(type);
    if (!isListType(list)) {
        return false;
    }

    const item = unwrapOptionalType(list[1]);

    return item[0] === DATA_TYPE && isDataTypeNumeric(item[1]);
}

export function isHistogramType(rawField: TypeArray): rawField is HistogramContentType {
    const field = unwrapOptionalType(rawField);
    if (field[0] === STRUCT_TYPE) {
        const struct = fromPairs_(field[1]);
        return (
            ['Bins', 'Max', 'Min', 'WeightsSum'].every((key) =>
                Object.prototype.hasOwnProperty.call(struct, key),
            ) &&
            Array.isArray(struct.Bins) &&
            struct.Bins[0] === LIST_TYPE &&
            struct.Bins[1][0] === STRUCT_TYPE &&
            isEqual_(zip_(...struct.Bins[1][1])[0].sort(), ['Frequency', 'Position'])
        );
    }
    return false;
}

type HistogramShape = {kind: 'single' | 'list'} | {kind: 'tuple' | 'struct'; size: number};

export function getHistogramShape(rawType: TypeArray): HistogramShape | undefined {
    const type = unwrapOptionalType(rawType);

    switch (type[0]) {
        case STRUCT_TYPE: {
            const fields = type[1];
            if (isHistogramType(type)) {
                return {kind: 'single'};
            }
            if (fields.length && fields.every(([, field]) => isHistogramType(field))) {
                return {kind: 'struct', size: fields.length};
            }
            break;
        }
        case LIST_TYPE:
            if (isHistogramListType(type)) {
                return {kind: 'list'};
            }
            break;
        case TUPLE_TYPE:
            if (type[1].length && type[1].every(isHistogramType)) {
                return {kind: 'tuple', size: type[1].length};
            }
            break;
    }

    return undefined;
}

type OptionalType = [typeof OPTIONAL_TYPE, TypeArray];
export function isOptionalType(typeArray: unknown): typeArray is OptionalType {
    return (
        Array.isArray(typeArray) && typeArray[0] === OPTIONAL_TYPE && Array.isArray(typeArray[1])
    );
}
type ListType = [typeof LIST_TYPE, TypeArray];
export function isListType(typeArray: unknown): typeArray is ListType {
    return Array.isArray(typeArray) && typeArray[0] === LIST_TYPE && Array.isArray(typeArray[1]);
}
export function isStructType(typeArray: unknown): typeArray is StructType {
    return Array.isArray(typeArray) && typeArray[0] === STRUCT_TYPE && Array.isArray(typeArray[1]);
}

export function isTupleDataType(dataType: DataType): dataType is DataTypeTuple {
    return dataType.name === 'Tuple';
}

export function isListDataType(dataType: DataType): dataType is DataTypeList {
    return dataType.name === 'List';
}

export function isEmptyListDataType(dataType: DataType): dataType is DataTypeStruct {
    return dataType.name === 'EmptyList';
}

export function isStructDataType(dataType: DataType): dataType is DataTypeStruct {
    return dataType.name === 'Struct';
}

export function isVariantDataType(dataType: DataType): dataType is DataTypeVariant {
    return dataType.name === 'Variant';
}

type ComplexDataType =
    | {
          name: 'Set';
          complex: true;
          type: DataType;
      }
    | {
          name: 'Dict';
          complex: true;
          type: DataType[];
      }
    | DataTypeStruct
    | DataTypeTuple
    | DataTypeList
    | {
          name: 'Enum';
          complex: true;
          type: {name: string | number}[];
      }
    | DataTypeVariant
    | {
          name: 'Stream';
          complex: true;
          type: DataType;
      };
export function isComplexDataType(dataType: DataType): dataType is ComplexDataType {
    return Boolean(dataType.complex);
}
