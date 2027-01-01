// SHA-256 of a file (FIPS 180-4), read in pieces so its size doesn't matter.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include <bit>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <string>
#include <vector>
#ifdef __SHA__
#include <immintrin.h>
#endif

struct Sha256 {
  uint32_t h[8] = {0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
                   0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19};
  uint8_t block[64];
  uint64_t total = 0;

  void add(const uint8_t *data, size_t size) {
    while (size) {
      if (total % 64 == 0 && size >= 64) {
        const size_t whole = size / 64 * 64;

        mix(data, whole / 64);
        total += whole, data += whole, size -= whole;
        continue;
      }

      const size_t used = total % 64, part = size < 64 - used ? size : 64 - used;

      memcpy(block + used, data, part);
      total += part, data += part, size -= part;

      if (total % 64 == 0)
        mix(block, 1);
    }
  }

  std::string hex() {
    const uint64_t bits = total * 8;
    const uint8_t one = 0x80, zero = 0;
    uint8_t length[8];
    char text[65];

    for (int i = 0; i < 8; ++i)
      length[i] = uint8_t(bits >> (56 - 8 * i));

    add(&one, 1);
    while (total % 64 != 56)
      add(&zero, 1);
    add(length, 8);

    for (int i = 0; i < 8; ++i)
      snprintf(text + 8 * i, 9, "%08x", (unsigned)h[i]);

    return text;
  }

private:
  static constexpr uint32_t k[64] = {
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
      0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
      0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
      0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
      0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
      0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
      0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
      0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
      0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2};

#ifdef __SHA__
  // The PS5's processor has instructions for this: 6 times faster than the plain way below.
  void mix(const uint8_t *data, size_t blocks) {
    const __m128i order = _mm_set_epi64x(0x0c0d0e0f08090a0b, 0x0405060700010203);
    __m128i t = _mm_shuffle_epi32(_mm_loadu_si128((const __m128i *)h), 0xb1);
    __m128i b = _mm_shuffle_epi32(_mm_loadu_si128((const __m128i *)(h + 4)), 0x1b);
    __m128i a = _mm_alignr_epi8(t, b, 8);

    b = _mm_blend_epi16(b, t, 0xf0);

    for (; blocks--; data += 64) {
      const __m128i old_a = a, old_b = b;
      __m128i w[4];

      for (int i = 0; i < 4; ++i)
        w[i] = _mm_shuffle_epi8(_mm_loadu_si128((const __m128i *)(data + 16 * i)), order);

      for (int i = 0; i < 16; ++i) {
        __m128i &now = w[i % 4];
        const __m128i next = w[(i + 1) % 4], third = w[(i + 2) % 4], last = w[(i + 3) % 4];
        const __m128i sum = _mm_add_epi32(now, _mm_loadu_si128((const __m128i *)(k + 4 * i)));

        b = _mm_sha256rnds2_epu32(b, a, sum);
        a = _mm_sha256rnds2_epu32(a, b, _mm_shuffle_epi32(sum, 0x0e));
        now = _mm_sha256msg2_epu32(
            _mm_add_epi32(_mm_sha256msg1_epu32(now, next), _mm_alignr_epi8(last, third, 4)), last);
      }

      a = _mm_add_epi32(a, old_a);
      b = _mm_add_epi32(b, old_b);
    }

    t = _mm_shuffle_epi32(a, 0x1b);
    b = _mm_shuffle_epi32(b, 0xb1);
    _mm_storeu_si128((__m128i *)h, _mm_blend_epi16(t, b, 0xf0));
    _mm_storeu_si128((__m128i *)(h + 4), _mm_alignr_epi8(b, t, 8));
  }
#else
  void mix(const uint8_t *data, size_t blocks) {
    for (; blocks--; data += 64) {
      uint32_t w[64], s[8];

      for (int i = 0; i < 16; ++i)
        w[i] = uint32_t(data[4 * i]) << 24 | uint32_t(data[4 * i + 1]) << 16 |
               uint32_t(data[4 * i + 2]) << 8 | data[4 * i + 3];

      for (int i = 16; i < 64; ++i)
        w[i] = w[i - 16] + w[i - 7] +
               (std::rotr(w[i - 15], 7) ^ std::rotr(w[i - 15], 18) ^ w[i - 15] >> 3) +
               (std::rotr(w[i - 2], 17) ^ std::rotr(w[i - 2], 19) ^ w[i - 2] >> 10);

      memcpy(s, h, sizeof(s));

      for (int i = 0; i < 64; ++i) {
        const uint32_t a = s[0], e = s[4];
        const uint32_t t = s[7] + (std::rotr(e, 6) ^ std::rotr(e, 11) ^ std::rotr(e, 25)) +
                           ((e & s[5]) ^ (~e & s[6])) + k[i] + w[i];
        const uint32_t u = (std::rotr(a, 2) ^ std::rotr(a, 13) ^ std::rotr(a, 22)) +
                           ((a & s[1]) ^ (a & s[2]) ^ (s[1] & s[2]));

        memmove(s + 1, s, 7 * sizeof(s[0]));
        s[4] += t;
        s[0] = t + u;
      }

      for (int i = 0; i < 8; ++i)
        h[i] += s[i];
    }
  }
#endif
};

// Empty when the file can't be read to its end.
inline std::string sha256_file(const std::string &path) {
  FILE *file = fopen(path.c_str(), "rb");
  std::vector<uint8_t> buffer(1 << 20);
  Sha256 sum;
  size_t count;

  if (!file)
    return "";

  while ((count = fread(buffer.data(), 1, buffer.size(), file)))
    sum.add(buffer.data(), count);

  const bool fine = !ferror(file);

  fclose(file);

  return fine ? sum.hex() : "";
}
