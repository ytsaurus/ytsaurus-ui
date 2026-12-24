#!/bin/bash

base=$(readlink -f $(dirname $0)/..)

target_file="$base/src/ui/components/Icon/icons-table.md"
input_dir="$base/src/ui/assets/img/svg/icons/"

# Clear the existing file
>$target_file

printf "|Name|Custom Icons|@gravity-ui/icons|preview|  \n" >>$target_file
printf "|-|-|-|-|  \n" >>$target_file

# Generate the icon comparison table.
for svg_file_name in $(ls $input_dir); do
    icon_name=${svg_file_name%.*}
    res=$(find node_modules/@gravity-ui/icons/ -name "$icon_name.svg" -type f -printf "%f\n")
    echo $res
    printf "|$icon_name|<img src='../../assets/img/svg/icons/$icon_name.svg'>|$res|" >>$target_file

    if [[ $res != '' ]]; then
        printf "<img src='../../../../node_modules/@gravity-ui/icons/svgs/$icon_name.svg'>|  \n" >>$target_file
    else
        printf " |  \n" >>$target_file
    fi
done
