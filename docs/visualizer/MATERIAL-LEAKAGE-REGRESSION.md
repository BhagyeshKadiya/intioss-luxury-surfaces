# Material Leakage & Determinism Regression

1. **Uniform Solid-Color Replacement Test:** On a high-contrast diagonal-veined floor with furniture/rug cutouts, replacing with a uniform RGB texture (`[242, 238, 230]`) yielded **100% exact pixel match** across all interior `T − P` pixels in `hardMaskPngBase64`, **`0` protected leakage pixels**, and **`0` outside-mask leakage pixels** (`original` pixels outside `T − P` remained byte-for-byte identical).
2. **Direct vs Sequential Material Switching:**
   - `A: Original -> Golden Statuario`
   - `B: Original -> Thassos White`
   - `C: Original -> Golden Statuario -> Thassos White`
   - `D: Original -> Golden Statuario -> Thassos White -> Golden Statuario`
   - Verified `B == C` and `A == D` byte-for-byte on lossless PNG arrays.
3. **10× Repeat Determinism:** 10 consecutive renders of the identical configuration produced byte-for-byte identical PNG outputs with zero cumulative darkening or transparency.
4. **Bookmatch Reset:** `off -> two_slab -> off` restored byte-for-byte identical ordinary tiling.
