#!/bin/sh
cd "$(dirname "$0")" || exit 1
while :; do node dimotion.mjs; [ $? -eq 75 ] || break; TANPA_BUKA=1; export TANPA_BUKA; done
