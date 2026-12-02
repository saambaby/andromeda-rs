# andromeda-diff

Differential test harness. It builds ggml from the pinned `vendor/llama.cpp` submodule, binds a minimal slice of its C API, and compares each kernel against the ggml op on identical random inputs.

- `unsafe` is allowed here for the C bindings.
