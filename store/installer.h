// Installs, updates and removes apps of our list, one after another, on its own thread. No PS5
// parts in here, so the whole thing is tested on the PC.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include "json.h"
#include "sha256.h"
#include "unpack.h"

#include <algorithm>
#include <atomic>
#include <functional>
#include <map>
#include <mutex>
#include <string>
#include <vector>

#include <cerrno>
#include <dirent.h>
#include <pthread.h>
#include <sys/time.h>
#include <unistd.h>

// inside: the version in the app's own param.json. disk: its size when it is unpacked. older: the
// version before this one, or nothing. page: it isn't on our list but comes from a GitHub page someone chose
// (pages.h). There the file says if it is newer, as not everyone counts up the version inside.
// file: it is installed from this .zip on a USB drive, and nothing is downloaded.
struct App {
  std::string id, name, url, sha256, inside;
  uint64_t size = 0, disk = 0;
  std::vector<App> older = {};
  bool page = false;
  std::string file = "";
};

// It becomes a folder name, and the PS5's own apps are not for us.
inline bool good_id(const std::string &id) {
  return id.size() == 9 && id.find_first_not_of("ABCDEFGHIJKLMNOPQRSTUVWXYZ") == 4 && id.find_first_not_of("0123456789", 4) == id.npos && !id.starts_with("NPXS");
}

inline bool good_sum(const std::string &sum) { return sum.size() == 64 && sum.find_first_not_of("0123456789abcdef") == sum.npos; }

inline std::vector<std::string> names_in(const std::string &folder) {
  std::vector<std::string> names;

  if (DIR *dir = opendir(folder.c_str())) {
    while (const dirent *one = readdir(dir))
      if (one->d_name[0] != '.')
        names.push_back(one->d_name);
    closedir(dir);
  }

  return names;
}

// Links are listed as files, never followed. Every folder comes before what is in it.
inline void list_all(const std::string &path, std::vector<std::string> &files,
                     std::vector<std::string> &folders) {
  struct stat info;

  if (lstat(path.c_str(), &info))
    return;

  if (!S_ISDIR(info.st_mode)) {
    files.push_back(path);
    return;
  }

  folders.push_back(path);

  if (DIR *folder = opendir(path.c_str())) {
    while (const dirent *entry = readdir(folder))
      if (strcmp(entry->d_name, ".") && strcmp(entry->d_name, ".."))
        list_all(path + "/" + entry->d_name, files, folders);

    closedir(folder);
  }
}

inline void remove_all(const std::string &path) {
  std::vector<std::string> files, folders;

  list_all(path, files, folders);
  side_by_side(files.size(), [&](size_t at) { unlink(files[at].c_str()); });

  for (auto folder = folders.rbegin(); folder != folders.rend(); ++folder)
    rmdir(folder->c_str());
}

inline bool exists(const std::string &path) {
  struct stat info;
  return !lstat(path.c_str(), &info);
}

// The start of a file, up to about `most` bytes. "" when it isn't there.
inline std::string read_file(const std::string &path, size_t most) {
  std::string text;

  if (FILE *file = fopen(path.c_str(), "rb")) {
    char buffer[4096];

    for (size_t count; text.size() < most && (count = fread(buffer, 1, sizeof(buffer), file));)
      text.append(buffer, count);

    fclose(file);
  }

  return text;
}

// All of it or nothing: the old file stays when the PS5 goes off in the middle.
// The mounter can be scanning a folder at the moment it has to move (seen once in 60 removals), so it gets 5 seconds.
inline bool moved(const std::string &from, const std::string &to) {
  for (int tries = 0; rename(from.c_str(), to.c_str()); ++tries) {
    if (errno == ENOENT || tries == 20)
      return false;
    usleep(250000);
  }

  return true;
}

inline bool write_file(const std::string &path, const std::string &text) {
  const std::string fresh = path + ".new";
  FILE *file = fopen(fresh.c_str(), "wb");

  if (!file)
    return false;

  const bool whole = fwrite(text.data(), 1, text.size(), file) == text.size();
  return !fclose(file) && whole && !rename(fresh.c_str(), path.c_str());
}

// "1.2.0" and "01.002.000" are the same version.
inline bool newer(const std::string &a, const std::string &b) {
  const char *left = a.c_str(), *right = b.c_str();

  while (*left || *right) {
    char *left_end, *right_end;
    const unsigned long one = strtoul(left, &left_end, 10), two = strtoul(right, &right_end, 10);

    if (one != two)
      return one > two;

    left = left_end + strcspn(left_end, "0123456789");
    right = right_end + strcspn(right_end, "0123456789");
  }

  return false;
}

// Moves everything the new version doesn't have from the old folder to the new one: many apps keep
// their settings and saves in their own folder. The parts Sony's system reads are never the user's.
// shortcut: a file that came with the app and was changed by it is replaced; keep a list of what we
// installed if an app turns up that keeps its settings that way.
inline bool carry(const std::string &old, const std::string &now, bool top = true) {
  bool fine = true;

  if (DIR *folder = opendir(old.c_str())) {
    while (const dirent *entry = readdir(folder)) {
      const std::string name = entry->d_name, from = old + "/" + name, to = now + "/" + name;
      struct stat a, b;

      if (name == "." || name == ".." || (top && (name == "sce_sys" || name == "sce_module")) || lstat(from.c_str(), &a))
        continue;
      if (lstat(to.c_str(), &b))
        fine &= !rename(from.c_str(), to.c_str());
      else if (S_ISDIR(a.st_mode) && S_ISDIR(b.st_mode))
        fine &= carry(from, to, false);
    }

    closedir(folder);
  }

  return fine;
}

class Installer {
public:
  using Progress = std::function<bool(uint64_t, uint64_t)>;

  // All three folders are on the same drive: an app is put in place with one move.
  std::string work, homebrew, tiles;
  std::vector<App> apps;
  // When it breaks off it may leave the file and a ".parts" next to it, to go on later. `sum` is the
  // checksum of the whole file.
  std::function<bool(const std::string &url, const std::string &path, const std::string &sum, const Progress &)> fetch;
  // Asks the mounter to do something with an app. "" when it did, "missing" when it doesn't know
  // the app, else why not.
  std::function<std::string(const std::string &what, const std::string &id)> mounter;
  std::function<bool(const std::string &id)> running;
  std::function<bool(const App &)> left; // they went back from this version
  // Only for apps with a page: the checksum of the file that is installed, and that one is put in or taken away.
  std::function<std::string(const std::string &id)> have;
  std::function<void(const App &, const std::string &kind)> landed;
  std::function<void(const std::string &)> log;
  int tile_seconds = 60, patience = 15;

  // Whatever an earlier run left behind. When the PS5 went off in the middle of an update or a
  // removal, the app was moved here, so that is finished or undone first.
  void clean() {
    std::vector<std::string> left;

    if (DIR *folder = opendir(work.c_str())) {
      while (const dirent *entry = readdir(folder))
        left.push_back(entry->d_name);

      closedir(folder);
    }

    for (const std::string &name : left) {
      const std::string id = name.size() == 13 ? name.substr(4) : "", from = work + "/" + name, to = homebrew + "/" + id;

      if (id.empty())
        continue;
      if (name.starts_with("old-") && exists(to))
        finish_update(id);
      else if (name.starts_with("old-") || (name.starts_with("bye-") && exists(tiles + "/" + id) && !exists(to)))
        rename(from.c_str(), to.c_str());

      // An app that couldn't be moved back stays here for the next time.
      if (name.starts_with("old-") && exists(from))
        return;
    }

    // A download that broke off can go on for a week.
    struct stat info;
    const bool keep = !stat((work + "/download.zip.parts").c_str(), &info) && time(nullptr) - info.st_mtime < 7 * 86400;

    for (const std::string &name : left)
      if (name != "." && name != ".." && !(keep && name.starts_with("download.zip")))
        remove_all(work + "/" + name);

    mkdir(work.c_str(), 0777);
  }

  bool installed(const App &app) const { return exists(tiles + "/" + app.id) || ours(app); }

  // Only what is in our folder can be updated or removed, not a copy on a USB drive.
  bool ours(const App &app) const { return exists(homebrew + "/" + app.id + "/eboot.bin"); }

  // The version that is installed, "" when we can't tell.
  std::string version(const App &app) const {
    return detail(homebrew + "/" + app.id, "contentVersion");
  }

  bool outdated(const App &app) const {
    return behind(app) && !(left && left(app));
  }

  // The older version is on it, and they chose that.
  bool gone_back(const App &app) const { return behind(app) && left && left(app); }

  bool can_go_back(const App &app) const {
    return ours(app) && !behind(app) && !app.older.empty() && (app.page || newer(version(app), app.older[0].inside));
  }

  uint64_t room() const {
    struct statvfs disk;
    return statvfs(work.c_str(), &disk) ? 0 : uint64_t(disk.f_bavail) * disk.f_frsize;
  }

  bool busy() {
    std::lock_guard<std::mutex> guard(lock);
    return working;
  }

  // step: idle, starting, or what is going on with `id` now. waiting: what comes after it. ended: how the last
  // job of each app ended since the helper started, "" when it went well.
  std::string status() {
    std::lock_guard<std::mutex> guard(lock);
    nlohmann::json out = {{"step", step == "idle" && working ? "starting" : step}, {"id", id}, {"kind", kind}, {"done", done}, {"total", total},
                          {"waiting", nlohmann::json::array()}, {"ended", nlohmann::json::object()}};

    for (const Job &job : queue)
      out["waiting"].push_back(job.app.id);
    for (const auto &[app, end] : ended) {
      out["ended"][app] = {{"kind", end.kind}, {"why", end.why}};
      if (!end.other.empty())
        out["ended"][app]["other"] = end.other;
    }

    return out.dump();
  }

  // The app that was in a page's download instead of this one. "" when that isn't how it ended.
  std::string other(const std::string &wanted) {
    std::lock_guard<std::mutex> guard(lock);
    const auto end = ended.find(wanted);
    return end == ended.end() ? "" : end->second.other;
  }

  // False when the app isn't on the list. An app that is already in the queue stays there once.
  bool install(const std::string &wanted) { return add(wanted, ""); }
  bool remove(const std::string &wanted) { return add(wanted, "remove"); }
  bool go_back(const std::string &wanted) { return add(wanted, "back"); }
  bool install_file(const App &app) { return enqueue(app, ""); }

  // Another page or version is offered now, so how the last try ended says nothing about it.
  void forget(const std::string &wanted) {
    std::lock_guard<std::mutex> guard(lock);
    ended.erase(wanted);
  }

  // Takes it out of the queue, or stops it when it is being downloaded or unpacked.
  void stop(const std::string &wanted) {
    std::lock_guard<std::mutex> guard(lock);

    if (step != "idle" && wanted == id)
      stopping = true;
    else
      queue.erase(std::remove_if(queue.begin(), queue.end(), [&](const Job &job) { return job.app.id == wanted; }), queue.end());
  }

private:
  // A copy, because the list can be replaced while an app waits. what: "" to install or update,
  // "remove", or "back" with the older version as the app.
  struct Job {
    App app;
    std::string what;
  };

  struct End {
    std::string kind, why, other = "";
  };

  std::mutex lock;
  std::vector<Job> queue;
  std::map<std::string, End> ended;
  std::string step = "idle", id, kind, found; // found: the app that was in the download
  uint64_t done = 0, total = 0;
  bool working = false;
  std::atomic<bool> stopping{false};

  static std::string detail(const std::string &folder, const char *name) {
    const nlohmann::json info = nlohmann::json::parse(read_file(folder + "/sce_sys/param.json", 65536), nullptr, false);
    const auto found = info.is_object() ? info.find(name) : info.end();

    return info.is_object() && found != info.end() && found->is_string() ? found->get<std::string>() : "";
  }

  bool behind(const App &app) const {
    if (app.page)
      return ours(app) && have && have(app.id) != app.sha256;

    const std::string now = ours(app) ? version(app) : "";
    return !now.empty() && newer(app.inside, now);
  }

  bool add(const std::string &wanted, const std::string &what) {
    for (const App &app : apps)
      if (wanted == app.id && (what != "back" || can_go_back(app)))
        return enqueue(what == "back" ? app.older[0] : app, what);

    return false;
  }

  bool enqueue(const App &app, const std::string &what) {
    std::lock_guard<std::mutex> guard(lock);

    if ((step != "idle" && id == app.id) || std::any_of(queue.begin(), queue.end(), [&](const Job &job) { return job.app.id == app.id; }))
      return true;

    ended.erase(app.id);
    queue.push_back({app, what});

    if (!working && !(working = start())) {
      queue.clear();
      ended[app.id] = {what.empty() ? "install" : what, "helper"};
    }

    return true;
  }

  bool start() {
    pthread_attr_t attributes;
    pthread_t thread;

    pthread_attr_init(&attributes);
    pthread_attr_setstacksize(&attributes, 1 << 20);
    pthread_attr_setdetachstate(&attributes, PTHREAD_CREATE_DETACHED);

    const bool started = !pthread_create(&thread, &attributes, [](void *self) -> void * {
      static_cast<Installer *>(self)->run();
      return nullptr;
    }, this);

    pthread_attr_destroy(&attributes);
    return started;
  }

  void set(const char *next, uint64_t now = 0, uint64_t all = 0) {
    std::lock_guard<std::mutex> guard(lock);
    step = next, done = now, total = all;
  }

  void run() {
    for (;;) {
      Job job;

      {
        std::lock_guard<std::mutex> guard(lock);

        if (queue.empty()) {
          step = "idle", id = kind = "", working = false;
          return;
        }

        job = queue.front();
        queue.erase(queue.begin());
        stopping = false;
        id = job.app.id, kind = !job.what.empty() ? job.what : ours(job.app) ? "update" : "install";
        step = job.what == "remove" ? "removing" : "downloading", done = 0, total = job.app.size;
      }

      const std::string why = job.what == "remove" ? take_away(job.app) : put_in(job.app, job.what == "back");

      if (log)
        log(job.app.name + ": " + kind + ", " + (why.empty() ? "done" : why));

      if ((job.app.page || !job.app.file.empty()) && landed && (why.empty() || why == "no_tile"))
        landed(job.app, kind);

      std::lock_guard<std::mutex> guard(lock);
      ended[job.app.id] = {kind, why, why == "other" ? found : ""};
      step = "idle", id = "";
    }
  }

  bool open_now(const App &app) const { return running && running(app.id); }

  // The mounter says no while it is looking through the drives or another app is starting.
  std::string ask(const char *what, const App &app) {
    std::string why = "off";

    for (int i = 0; mounter && i < patience && !(why = mounter(what, app.id)).empty() && why != "missing"; ++i)
      sleep(1);

    return why;
  }

  bool tile_is(const App &app, bool there) const {
    for (int i = 0; i < tile_seconds * 2; ++i) {
      if (exists(tiles + "/" + app.id) == there)
        return true;
      usleep(500000);
    }

    return false;
  }

  // Both versions are there: take the user's own files along, then drop the old one.
  void finish_update(const std::string &app) {
    const std::string old = work + "/old-" + app;

    if (carry(old, homebrew + "/" + app))
      remove_all(old);
    else if (log)
      log(app + ": some files of the old version could not be moved, they stay in " + old);
  }

  std::string put_in(const App &app, bool back) {
    const std::string why = work_on(app, back);

    if (app.file.empty() && why != "network" && why != "other") { // for another app they are asked first, and then it is used
      remove_all(work + "/download.zip");
      remove_all(work + "/download.zip.parts");
    }

    remove_all(work + "/" + app.id);
    return why;
  }

  std::string work_on(const App &app, bool back) {
    const std::string zip = app.file.empty() ? work + "/download.zip" : app.file, target = homebrew + "/" + app.id, fresh = work + "/" + app.id,
                      old = work + "/old-" + app.id;
    const bool update = ours(app);

    if (back ? !update : installed(app) && !(app.file.empty() ? outdated(app) : behind(app)))
      return back ? "elsewhere" : "exists";
    if (update && open_now(app))
      return "open";
    if (exists(old))
      return "helper"; // files of the user that could not be moved last time

    // What is left of an earlier download is used or replaced, so its room counts as free.
    struct stat part;
    const uint64_t have = stat(zip.c_str(), &part) ? 0 : std::min<uint64_t>((uint64_t)part.st_blocks * 512, app.size);

    if (!has_room(work, app.size - have + app.disk))
      return "space";

    if (app.page && exists(zip))
      set("checking");

    for (bool again = exists(zip + ".parts"), here = !app.file.empty() || (app.page && exists(zip) && sha256_file(zip) == app.sha256); !here; again = false) {
      // More than we expect can't be the file we tested.
      if (!fetch(app.url, zip, app.sha256, [&](uint64_t now, uint64_t) {
            set("downloading", now, app.size);
            return !stopping && now <= app.size;
          }))
        return stopping ? "stopped" : "network";

      set("checking");

      if (sha256_file(zip) == app.sha256)
        break;
      if (!again)
        return "changed";

      // When the PS5 went off, part of what was there may never have reached the disk.
      remove_all(zip);
      remove_all(zip + ".parts");
    }

    const std::string problem = unpack_app(zip, app.id, work, [&](uint64_t now, uint64_t all) {
      set("unpacking", now, all);
      return !stopping;
    });

    if (!problem.empty())
      return problem;
    if (app.page && (found = detail(fresh, "titleId")) != app.id)
      return good_id(found) ? "other" : "broken";

    // Too late to stop after this. The new version goes in with one move, so the mounter never sees
    // half an app, and the old one stays whole until then.
    set("adding");
    mkdir(homebrew.c_str(), 0777);

    if (update) {
      if (open_now(app))
        return "open";

      const std::string why = ask("unmount", app);

      if (!why.empty() && why != "missing")
        return "busy";
      if (!moved(target, old))
        return "helper";
      if (!moved(fresh, target)) {
        moved(old, target);
        return "helper";
      }

      finish_update(app.id);
      return "";
    }

    // The mounter leaves an app alone until its sce_sys is 10 seconds old, as it may still be copied.
    // Ours is complete, and a date in the future skips that. If it ever doesn't, we only wait longer.
    const timeval soon[2] = {{time(nullptr) + 60, 0}, {time(nullptr) + 60, 0}};

    utimes((fresh + "/sce_sys").c_str(), soon);

    if (!moved(fresh, target))
      return "helper";
    if (mounter)
      mounter("scan", app.id);

    return tile_is(app, true) ? "" : "no_tile";
  }

  std::string take_away(const App &app) {
    const std::string target = homebrew + "/" + app.id, bye = work + "/bye-" + app.id;

    if (!ours(app))
      return "elsewhere";
    if (open_now(app))
      return "open";

    // Moved away first, or the mounter finds it again and puts it back on the home screen.
    remove_all(bye);

    if (!moved(target, bye))
      return "helper";

    const std::string why = exists(tiles + "/" + app.id) ? ask("uninstall", app) : "";

    if ((!why.empty() && why != "missing") || !tile_is(app, false)) {
      moved(bye, target);
      return "busy";
    }

    remove_all(bye);
    return "";
  }
};
