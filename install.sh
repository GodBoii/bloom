#!/bin/sh
set -eu

repo_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
install_dir="${BUN_INSTALL:-$HOME/.bun}/bin"

if ! command -v bun >/dev/null 2>&1; then
    printf 'Error: Bun is required to build bloom.\n' >&2
    exit 1
fi

cd "$repo_dir"
bun install --frozen-lockfile --ignore-scripts
mkdir -p "$repo_dir/dist" "$install_dir"

bun build \
    --compile \
    --minify \
    "$repo_dir/index.ts" \
    --outfile "$repo_dir/dist/bloom"

install -m 755 "$repo_dir/dist/bloom" "$install_dir/bloom"

printf 'Installed %s\n' "$install_dir/bloom"

case ":$PATH:" in
    *":$install_dir:"*) ;;
    *) printf 'Add %s to your PATH.\n' "$install_dir" ;;
esac
