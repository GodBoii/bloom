#!/bin/sh
set -eu

fail() {
    printf 'Error: %s\n' "$1" >&2
    exit 1
}

main() {
    case "$(uname -s)" in
        Darwin) os=darwin ;;
        Linux) os=linux ;;
        *) fail "Bloom releases support macOS and Linux." ;;
    esac
    case "$(uname -m)" in
        arm64|aarch64) arch=arm64 ;;
        x86_64|amd64) arch=x64 ;;
        *) fail "Bloom requires ARM64 or x86-64." ;;
    esac

    url=https://github.com/proudhAteR/bloom/releases/latest/download
    archive="bloom-$os-$arch.tar.gz"
    bin=${BLOOM_INSTALL_DIR:-"$HOME/.local/bin"}
    case "$bin" in
        /*) ;;
        *) fail "BLOOM_INSTALL_DIR must be an absolute path." ;;
    esac
    [ ! -d "$bin/bloom" ] || fail "$bin/bloom is a directory."
    tmp=$(mktemp -d)
    trap 'rm -rf "$tmp"' EXIT
    curl -q -fsSL --proto =https --proto-redir =https "$url/SHA256SUMS" -o "$tmp/SHA256SUMS"
    curl -q -fsSL --proto =https --proto-redir =https "$url/$archive" -o "$tmp/$archive"
    expected=$(awk -v name="$archive" '$2 == name {print $1}' "$tmp/SHA256SUMS")
    if command -v sha256sum >/dev/null 2>&1; then
        digest=$(sha256sum "$tmp/$archive")
    else
        digest=$(shasum -a 256 "$tmp/$archive")
    fi
    [ "${digest%% *}" = "$expected" ] || fail "Checksum mismatch for $archive."

    tar -xOzf "$tmp/$archive" bloom > "$tmp/bloom"
    [ -s "$tmp/bloom" ] || fail "Missing Bloom executable."
    mkdir -p "$bin"
    staged=$(mktemp "$bin/.bloom.XXXXXXXX")
    trap 'rm -rf "$tmp"; rm -f "$staged"' EXIT
    install -m 755 "$tmp/bloom" "$staged"
    mv -f "$staged" "$bin/bloom"
    printf 'Installed Bloom at %s/bloom\n' "$bin"
    case ":$PATH:" in
        *":$bin:"*) ;;
        *) printf 'Add %s to your PATH.\n' "$bin" ;;
    esac
}

main
