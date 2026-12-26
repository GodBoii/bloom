#!/usr/bin/env bash
set -eu

# Exercise the release commands in an isolated directory without contacting GitHub.
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/.github/releases" "$work/artifacts"
cp .github/{prepare-installer,draft-release}.sh "$work/.github/"
cp get.sh "$work/"
cd "$work"
export GITHUB_ENV="$work/env" GITHUB_EVENT_NAME=push
touch artifacts/bloom-{darwin,linux}-{arm64,x64}.tar.gz
mkdir bin
cat > bin/gh <<'MOCK'
#!/bin/sh
printf '%s\n' "$@"
MOCK
chmod +x bin/gh
export PATH="$work/bin:$PATH"
unset GH_TOKEN GITHUB_TOKEN
if ! command -v sha256sum >/dev/null; then
    printf '%s\n' '#!/bin/sh' 'exec shasum -a 256 "$@"' > bin/sha256sum
    chmod +x bin/sha256sum
fi

for version in 0.1.0-alpha.1 0.1.0-beta.2 0.1.0-rc.1 0.1.0; do
    export GITHUB_REF_NAME="v$version"
    echo "{\"version\":\"$version\"}" > package.json
    bash .github/prepare-installer.sh
    grep -Fq "/releases/download/v$version" dist/get.sh
    cp dist/get.sh artifacts/
    if [[ "$version" == *-* ]]; then
        echo "Test notes" > ".github/releases/v$version.md"
    fi
    bash .github/draft-release.sh > args
    grep -qx -- --draft args
    grep -qx -- --verify-tag args
    if [[ "$version" == *-* ]]; then
        grep -qx -- --prerelease args
        grep -qx -- --latest=false args
        grep -Fxq ".github/releases/v$version.md" args
    else
        if grep -qx -- --prerelease args; then exit 1; fi
        grep -qx -- --generate-notes args
    fi
done

for version in 0.1.0-alpha 0.1.0-alpha.01 0.1.0-preview.1 01.0.0; do
    echo "{\"version\":\"$version\"}" > package.json
    if GITHUB_REF_NAME="v$version" bash .github/prepare-installer.sh 2>/dev/null; then exit 1; fi
done
echo '{"version":"0.1.0"}' > package.json
if GITHUB_REF_NAME=v0.2.0 bash .github/prepare-installer.sh 2>/dev/null; then exit 1; fi
GITHUB_EVENT_NAME=workflow_dispatch GITHUB_REF_NAME=main bash .github/prepare-installer.sh
