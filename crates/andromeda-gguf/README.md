# andromeda-gguf

GGUF file reader: header, metadata key/values, tensor index, and a memory-mapped data section with zero-copy tensor views. Also holds the quantized block type definitions and scalar dequantization.

- Depends on `andromeda-core`.
- `unsafe` is limited to the mmap.
