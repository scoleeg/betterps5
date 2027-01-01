// The online list. The file is our signature (64 bytes) followed by the list, so it can never be
// half new, and it doesn't matter who sends it: only a list signed with our key is used.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include "list.h"

extern "C" {
#include "tweetnacl.h"
}

constexpr uint64_t LIST_MAX = 4 << 20;

// The list in the file, "" when it isn't there or isn't signed with this key.
inline std::string signed_list(const std::string &path, const unsigned char *key) {
  const std::string whole = read_file(path, LIST_MAX + 1);
  std::string text(whole.size(), 0);
  unsigned long long size = 0;

  if (whole.size() <= crypto_sign_BYTES || whole.size() > LIST_MAX ||
      crypto_sign_open((unsigned char *)text.data(), &size, (const unsigned char *)whole.data(), whole.size(), key))
    return "";

  text.resize(size);
  return text;
}

// The saved online list, unless the one inside this program is as new.
inline List newest(const std::string &built_in, const std::string &saved, const unsigned char *key) {
  const List ours(built_in), online(signed_list(saved, key));
  return !online.apps.empty() && online.number > ours.number ? online : ours;
}

// Downloads the list and keeps it when it is newer. An older one is refused: it is really ours, but
// someone could send it to bring back a bad app. "" when it went well, else why not.
inline std::string get_list(const std::function<bool(const std::string &path)> &fetch, const std::string &built_in,
                            const std::string &saved, const unsigned char *key) {
  const std::string fresh = saved + ".new";
  std::string why = "network";

  if (fetch(fresh)) {
    const List got(signed_list(fresh, key));
    const uint64_t now = newest(built_in, saved, key).number;

    why = got.apps.empty() ? "not signed by us, or empty" : got.number < now ? "older than ours" : "";

    if (why.empty() && got.number > now && rename(fresh.c_str(), saved.c_str()))
      why = "could not be saved";
  }

  unlink(fresh.c_str());
  return why;
}
