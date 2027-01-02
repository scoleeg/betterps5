// A new version of BetterPS5 itself. Each one has its own folder, named after its version, with
// betterps5.elf and note.signed. The file someone loads looks there first, and starts a newer one
// instead of itself. So it doesn't matter where that file came from, and it never has to be replaced.
// The starter uses choose(), the store's helper the rest. No PS5 parts in here, so it is tested on the PC.
//   trying: it was started and hasn't run for a while yet. tried: the same, but the next start may still end early.
//   works: it has run for a while. failed: it never got that far.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include "backup.h"
#include "online.h"

#define LOAD_FILE SYS_TMP "load_update" // asks the running starter to change to the newest version now

constexpr uint64_t UPDATE_MAX = 64 << 20;

struct Release {
  std::string version, url, sha256, news;
  uint64_t size = 0;
};

// Empty when the note isn't signed by us or isn't for this PS5. The version becomes a folder name.
inline Release release(const std::string &path, const unsigned char *key, const std::string &firmware) {
  const nlohmann::json note = nlohmann::json::parse(signed_list(path, key), nullptr, false);

  // A list of apps has the same key, so the note says what it is.
  if (!note.is_object() || text_of(note, "kind") != "BetterPS5" || !note.contains("firmware") || !note["firmware"].is_array())
    return {};

  const Release now{text_of(note, "version"), text_of(note, "url"), text_of(note, "sha256"), text_of(note, "news").substr(0, 600), number_of(note, "size")};
  const bool numbers = !now.version.empty() && now.version.size() < 16 && now.version.find_first_not_of("0123456789.") == now.version.npos &&
                       now.version.front() != '.' && now.version.back() != '.';
  const nlohmann::json &range = note["firmware"]; // the lowest and the highest
  const bool fits = range.size() == 2 && range[0].is_string() && range[1].is_string() && !newer(range[0].get<std::string>(), firmware) && !newer(firmware, range[1].get<std::string>());

  return numbers && fits && now.url.starts_with("https://") && now.size && now.size <= UPDATE_MAX && now.sha256.size() == 64 ? now : Release{};
}

inline bool whole(const std::string &file, const Release &now) {
  struct stat info;
  return !stat(file.c_str(), &info) && (uint64_t)info.st_size == now.size && sha256_file(file) == now.sha256;
}

struct Choice {
  Release release;    // nothing: start the one that asks
  std::string folder;
  std::string failed; // a version that didn't get through its last start, said once
};

// shortcut: this runs in the file people loaded first, and no update can repair it there. Keep it small.
inline Choice choose(const std::string &root, const std::string &own, const unsigned char *key, const std::string &firmware) {
  Choice best;

  for (const std::string &name : names_in(root)) {
    const std::string folder = root + "/" + name;
    const Release now = release(folder + "/note.signed", key, firmware);

    if (now.version != name || !newer(name, own))
      continue;

    if (exists(folder + "/trying") && !exists(folder + "/works") && !rename((folder + "/trying").c_str(), (folder + "/failed").c_str()))
      best.failed = name;

    if (!exists(folder + "/failed") && (best.folder.empty() || newer(name, best.release.version)) && whole(folder + "/betterps5.elf", now))
      best.release = now, best.folder = folder;
  }

  return best;
}

// Before a version is started. Without this note it must not be: nobody would see that it failed.
inline bool begins(const std::string &folder) {
  return exists(folder + "/works") || write_file(folder + "/trying", "");
}

// The version that was started says this first. Switching the PS5 off within the first minutes looks like a failure, so only
// the second start that ends early counts as one. It is done here and not in choose(), so older files that start this one profit too.
inline void started(const std::string &root, const std::string &version) {
  const std::string folder = root + "/" + version;

  if (!exists(folder + "/tried"))
    rename((folder + "/trying").c_str(), (folder + "/tried").c_str());
}

// It has run for a while. The file someone loaded has no folder, and needs none.
inline void runs_well(const std::string &root, const std::string &version) {
  const std::string folder = root + "/" + version;

  if (exists(folder) && write_file(folder + "/works", ""))
    unlink((folder + "/trying").c_str());
}

// Is it time to look again? By the clock, because our own seconds stand still in rest mode. Also when the clock was set back.
inline bool due(int64_t now, int64_t last, int64_t wait) { return now - last >= wait || now < last; }

class Updater {
public:
  std::string root, own, firmware, url;
  const unsigned char *key = nullptr;
  std::function<bool(const std::string &url, const std::string &path, const std::string &sum, const Installer::Progress &)> fetch;
  std::function<bool()> playing; // a game or an app is open
  std::function<void(const std::string &)> log;

  // What we found last time still counts without internet.
  void start() {
    mkdir(root.c_str(), 0777);
    take(release(root + "/offer.signed", key, firmware));
  }

  // Is there a newer one? False when nobody answered.
  bool look() {
    const std::string fresh = root + "/offer.new";

    set("looking");
    mkdir(root.c_str(), 0777); // someone may have deleted it since we started

    const bool came = fetch(url, fresh, "", [](uint64_t now, uint64_t) { return now <= LIST_MAX; });
    const Release now = came ? release(fresh, key, firmware) : Release{};

    log("Looked for a new BetterPS5: " + (!came ? "no answer" : now.version.empty() ? "nothing for this PS5, or not signed by us" : now.version));

    if (came && newer(now.version, own) && !rename(fresh.c_str(), (root + "/offer.signed").c_str()))
      take(now);
    else if (came)
      unlink((root + "/offer.signed").c_str()), take({});
    else
      take(found), why_if_none("network");

    unlink(fresh.c_str());
    return came;
  }

  void get() {
    const std::string part = root + "/part", file = part + "/betterps5.elf", folder = root + "/" + found.version;

    if (found.version.empty() || !exists(root + "/offer.signed"))
      return (void)look();

    set("downloading");
    mkdir(part.c_str(), 0777);

    if (!has_room(root, found.size * 2))
      return set("failed", "space");

    const bool came = fetch(found.url, file, found.sha256, [this](uint64_t now, uint64_t) { done = now; return now <= found.size; });

    if (!came || !whole(file, found)) {
      if (came)
        remove_all(part); // what broke off goes on next time
      log("Couldn't get " + found.version + (came ? ": not the right file" : ""));
      return set("failed", came ? "broken" : "network");
    }

    unlink((file + ".parts").c_str());
    remove_all(folder);

    if (!write_file(part + "/note.signed", read_file(root + "/offer.signed", LIST_MAX)) || rename(part.c_str(), folder.c_str()))
      return set("failed", "space");

    // The one that runs now stays, to go back to.
    for (const std::string &name : names_in(root))
      if (name != found.version && name != own && name.find_first_not_of("0123456789.") == name.npos)
        remove_all(root + "/" + name);

    log("Got " + found.version);
    set("ready");
  }

  // It didn't start, and someone wants to try once more.
  void again() {
    const std::string folder = root + "/" + found.version;

    if (step == "bad")
      unlink((folder + "/failed").c_str()), unlink((folder + "/tried").c_str()), take(found);
  }

  // The menu asks by itself once per version, and once more when it is downloaded.
  void asked() { write_file(root + "/asked", question()); }

  void set(const std::string &now, const std::string &reason = "") {
    const std::lock_guard<std::mutex> guard(mutex);
    step = now, why = reason;
  }

  bool is(const char *what) {
    const std::lock_guard<std::mutex> guard(mutex);
    return step == what;
  }

  std::string status() {
    const std::string now = question(), before = read_file(root + "/asked", 99);
    const std::lock_guard<std::mutex> guard(mutex);

    return nlohmann::json{{"now", own}, {"step", step}, {"why", why}, {"version", found.version}, {"news", found.news}, {"size", found.size},
                          {"done", done.load()}, {"ask", (step == "offer" || step == "ready") && before != now && !playing()}}.dump(-1, ' ', false, nlohmann::json::error_handler_t::replace);
  }

private:
  std::mutex mutex;
  std::string step = "none", why;
  Release found;
  std::atomic<uint64_t> done{0};

  std::string question() {
    const std::lock_guard<std::mutex> guard(mutex);
    return found.version + " " + step;
  }

  void why_if_none(const char *reason) {
    if (is("none"))
      set("failed", reason);
  }

  void take(const Release now) {
    const std::string folder = root + "/" + now.version;
    const bool here = newer(now.version, own) && release(folder + "/note.signed", key, firmware).sha256 == now.sha256 && whole(folder + "/betterps5.elf", now);
    const std::lock_guard<std::mutex> guard(mutex);

    found = newer(now.version, own) ? now : Release{};
    step = found.version.empty() ? "none" : !here ? "offer" : exists(folder + "/failed") ? "bad" : "ready";
    why = "";
    done = 0;
  }
};
