#!/bin/sh
set -eu

repo_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
install_dir=${BUN_INSTALL:-"$HOME/.bun"}/bin

mkdir -p "$repo_dir/dist" "$install_dir"
bun build --compile "$repo_dir/index.ts" --outfile "$repo_dir/dist/bloom"
install -m 755 "$repo_dir/dist/bloom" "$install_dir/bloom"
printf 'Installed %s\n' "$install_dir/bloom"

case ":$PATH:" in
    *":$install_dir:"*) ;;
    *) printf 'Add %s to your PATH to run bloom from anywhere.\n' "$install_dir" ;;
esac
