// How far each part of a download got, also kept in a file so a broken one can go on later.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include <cinttypes>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <string>
#include <vector>

struct Parts {
  uint64_t total = 0;       // 0 until the server says so
  std::vector<uint64_t> at; // the next byte each part needs

  explicit Parts(size_t count) : at(count) {}

  uint64_t start(size_t part) const { return total * part / at.size(); }
  uint64_t end(size_t part) const { return start(part + 1); }
  bool finished(size_t part) const { return total && at[part] == end(part); }

  void begin(uint64_t size) {
    total = size;

    for (size_t part = 0; part < at.size(); ++part)
      at[part] = start(part);
  }

  uint64_t done() const {
    uint64_t sum = 0;

    for (size_t part = 0; total && part < at.size(); ++part)
      sum += at[part] - start(part);

    return sum;
  }

  // `sum` is the checksum the whole file must have: it tells which file this is about.
  void save(const std::string &path, const std::string &sum) const {
    if (FILE *file = fopen(path.c_str(), "w")) {
      fprintf(file, "%s %" PRIu64 " %zu", sum.c_str(), total, at.size());

      for (const uint64_t one : at)
        fprintf(file, " %" PRIu64, one);

      fputs(" end\n", file);
      fclose(file);
    }
  }

  // False, with nothing changed, when it is about another file or `held`, the bytes on the disk,
  // are too few. What is on the disk can still be wrong, so the checksum has the last word.
  bool load(const std::string &path, const std::string &sum, uint64_t held) {
    FILE *file = fopen(path.c_str(), "r");
    char word[65] = "";
    size_t count = 0;
    Parts old(0);
    bool fine = file && !sum.empty() && fscanf(file, "%64s %" SCNu64 " %zu", word, &old.total, &count) == 3 &&
                word == sum && old.total && count && count <= 64;

    for (size_t part = 0; fine && part < count; ++part) {
      uint64_t one = 0;

      fine = fscanf(file, "%" SCNu64, &one) == 1;
      old.at.push_back(one);
    }

    fine = fine && fscanf(file, "%64s", word) == 1 && !strcmp(word, "end");

    for (size_t part = 0; fine && part < count; ++part)
      fine = old.at[part] >= old.start(part) && old.at[part] <= old.end(part) &&
             (old.at[part] == old.start(part) || old.at[part] <= held);

    if (file)
      fclose(file);
    if (fine)
      *this = old;

    return fine;
  }
};
