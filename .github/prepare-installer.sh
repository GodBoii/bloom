#!/usr/bin/env bash
set -eu

# Generate a self-contained installer for the exact release being built.
version=$(bun -p 'require("./package.json").version')
number='(0|[1-9][0-9]*)'
if ! [[ "$version" =~ ^$number\.$number\.$number(-(alpha|beta|rc)\.$number)?$ ]]; then
    echo "Unsupported release version: $version" >&2
    exit 1
fi
if [[ "$GITHUB_EVENT_NAME" == push && "$GITHUB_REF_NAME" != "v$version" ]]; then
    echo "Expected tag v$version, got $GITHUB_REF_NAME" >&2
    exit 1
fi

mkdir -p dist
sed "s|/releases/latest/download|/releases/download/v$version|" get.sh > dist/get.sh
grep -Fq "/releases/download/v$version" dist/get.sh
echo "BLOOM_VERSION=$version" >> "$GITHUB_ENV"
