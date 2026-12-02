# andromeda-cli (npm)

npm wrapper around the native `andromeda` binary, in the same shape as [openai/codex's `codex-cli`](https://github.com/openai/codex/tree/main/codex-cli). It contains no engine code. The Rust CLI lives in [`andromeda/cli`](../andromeda/cli).

`bin/andromeda.js` maps `process.platform`/`process.arch` to a Rust target triple, then looks for the binary in:

1. an optional per-platform package `andromeda-cli-<os>-<arch>`, at `vendor/<triple>/bin/andromeda`
2. this package's own `vendor/<triple>/bin/andromeda`

On Unix with a recent Node it `execve`s into the binary. Otherwise it spawns the binary, forwards SIGINT/SIGTERM/SIGHUP to it, and passes its exit code back (128 + signal number if a signal killed it).

## Local use

```sh
(cd ../andromeda && cargo build --release -p andromeda-cli)
npm run stage            # copies the binary to vendor/<host-triple>/bin/
node bin/andromeda.js --help
```

Run `python3 scripts/stage_native.py --target <triple>` to stage a cross-compiled build. The package is marked `"private": true` until there is a release flow.
