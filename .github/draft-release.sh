#!/usr/bin/env bash
set -eu

tag=$GITHUB_REF_NAME
args=(--verify-tag --draft --title "Bloom $tag")
if [[ "$tag" == *-* ]]; then
    args+=(--prerelease --latest=false)
fi
notes=".github/releases/$tag.md"
if [[ -s "$notes" ]]; then
    args+=(--notes-file "$notes")
else
    args+=(--generate-notes)
fi

(cd artifacts && sha256sum get.sh bloom-{darwin,linux}-{arm64,x64}.tar.gz > SHA256SUMS)
gh release create "$tag" "${args[@]}" artifacts/get.sh artifacts/SHA256SUMS \
    artifacts/bloom-{darwin,linux}-{arm64,x64}.tar.gz
