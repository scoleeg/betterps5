// Payloads on this PS5 and on USB drives: small programs that run next to everything else. Payload Manager's
// are shown too, in its own folders. Also finds the homebrew .zip files on a USB drive; the installer does the rest.
// No PS5 parts in here, so it is tested on the PC.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include "installer.h"
#include "list.h"

#include <cctype>
#include <thread>

// "nanoDNS_0.4a.elf" and "nanodns.elf" are both "nanodns": without the version and anything but letters and digits.
inline std::string plain_name(std::string name) {
  std::string out;

  if (name.size() > 4 && name.ends_with(".elf"))
    name.resize(name.size() - 4);
  for (size_t i = 0; i < name.size(); ++i) {
    const unsigned char c = (unsigned char)name[i], next = i + 1 < name.size() ? (unsigned char)name[i + 1] : 0, then = i + 2 < name.size() ? (unsigned char)name[i + 2] : 0;

    if (i && strchr("_- ", c) && (isdigit(next) || (tolower(next) == 'v' && isdigit(then))))
      break;
    if (isalnum(c) || c == '+')
      out += (char)tolower(c);
  }

  return out;
}

// Why BetterPS5 doesn't start it: two of these at once crash the menu or the whole PS5. "" when it is fine.
// shortcut: goes by the name, so a renamed file gets through. Look inside the file if that turns out to happen.
inline std::string clashes(const std::string &plain) {
  for (const auto &[part, why] : std::vector<std::pair<const char *, const char *>>{
           {"betterps5", "own"}, {"ps5pp", "own"}, {"ps5++", "own"}, {"kstuff", "kstuff"}, {"shadowmount", "mounter"}, {"krakenmount", "mounter"},
           {"nexhen", "menu"}, {"etahen", "menu"}, {"onionhen", "menu"}, {"zhithemes", "menu"}, {"autoload", "loader"}, {"elfldr", "loader"}})
    if (plain.find(part) != plain.npos)
      return why;

  return "";
}

// The app in a homebrew .zip, found the way unpack_app finds it. No id when there is none.
// icon: where its picture goes, "" for none.
inline App look_in_zip(const std::string &path, const std::string &icons) {
  mz_zip_archive zip{};
  App app{"", "", "", "", ""};

  if (!mz_zip_reader_init_file(&zip, path.c_str(), 0))
    return app;

  const auto text = [&](const std::string &name, size_t most) {
    const int at = mz_zip_reader_locate_file(&zip, name.c_str(), nullptr, MZ_ZIP_FLAG_CASE_SENSITIVE);
    mz_zip_archive_file_stat info;
    std::string out;

    if (at >= 0 && mz_zip_reader_file_stat(&zip, (mz_uint)at, &info) && info.m_uncomp_size <= most) {
      out.resize(info.m_uncomp_size);
      if (!mz_zip_reader_extract_to_mem(&zip, (mz_uint)at, out.data(), out.size(), 0))
        out.clear();
    }

    return out;
  };
  const std::string program = "/eboot.bin";
  std::vector<std::pair<std::string, nlohmann::json>> named, others;

  for (mz_uint i = 0; i < mz_zip_reader_get_num_files(&zip); ++i) {
    mz_zip_archive_file_stat info;

    if (!mz_zip_reader_file_stat(&zip, i, &info))
      continue;

    const std::string name = info.m_filename;
    app.disk += info.m_uncomp_size;
    if (!name.ends_with(program))
      continue;

    const std::string place = name.substr(0, name.size() - program.size() + 1);
    const nlohmann::json param = nlohmann::json::parse(text(place + "sce_sys/param.json", 65536), nullptr, false);

    if (const std::string id = text_of(param, "titleId"); good_id(id))
      (("/" + place).ends_with("/" + id + "/") ? named : others).push_back({place, param});
  }

  if (const auto &found = named.empty() ? others : named; found.size() == 1) {
    const auto &[place, param] = found[0];

    app.id = text_of(param, "titleId"), app.name = app_title(param, app.id), app.inside = text_of(param, "contentVersion"), app.file = path;

    // A new name for a new file, or the PS5 keeps showing the old picture.
    if (const std::string to = icons + "/" + app.id + "-" + std::to_string(app.disk) + ".png"; !icons.empty() && !exists(to))
      if (const std::string picture = text(place + "sce_sys/icon0.png", 4 << 20); !picture.empty())
        write_file(to, picture);
  }

  mz_zip_reader_end(&zip);
  return app;
}

class Payloads {
public:
  struct Program {
    int pid;
    int64_t born;
    std::string name, other, app; // other: the name of its first thread. app: the ID when it belongs to a real app
  };

  std::string own, manager, icons;                     // our folder, Payload Manager's, and pictures of apps on a drive
  std::function<std::vector<std::string>()> drives;    // "/mnt/usb0"...
  std::function<std::vector<Program>()> programs;
  std::function<int(const std::string &name, std::vector<uint8_t> &data)> spawn; // the process, or below 1
  std::function<void(int pid, bool hard)> end;
  std::function<void(const std::string &)> log;
  int patience = 30; // tenths of a second for a program to end by itself

  // Where: "ps5" or "usb". A file on a drive that is on the PS5 too is left out.
  nlohmann::json list() {
    std::vector<One> all = here();
    nlohmann::json out = {{"payloads", nlohmann::json::array()}, {"starting", ""}, {"failed", ""}};

    for (const One &one : on_drives())
      if (!added(all, one))
        all.push_back(one);

    const std::vector<Program> now = programs();

    for (const One &one : all)
      out["payloads"].push_back({{"path", one.path}, {"name", one.name}, {"version", one.version}, {"size", one.size}, {"where", one.usb ? "usb" : "ps5"},
                                 {"running", running(one, now) > 0}, {"why", one.why}});

    std::lock_guard<std::mutex> guard(lock);
    out["starting"] = starting, out["failed"] = failed;
    return out;
  }

  // What can be installed from the drives, besides packages.
  nlohmann::json usb(const Installer &store) {
    nlohmann::json out = nlohmann::json::array();
    const std::vector<One> mine = here();

    for (const One &one : on_drives())
      out.push_back({{"path", one.path}, {"kind", "payload"}, {"name", one.name}, {"size", one.size}, {"why", one.why}, {"installed", added(mine, one)}, {"update", false}});

    zips.clear();
    mkdir(icons.c_str(), 0777);
    for (const std::string &path : files(".zip")) {
      const App app = look_in_zip(path, icons);
      const std::string icon = icons + "/" + app.id + "-" + std::to_string(app.disk) + ".png", have = store.version(app);
      const bool update = store.ours(app) && !have.empty() && newer(app.inside, have);

      if (app.id.empty())
        continue;

      zips[path] = app;
      out.push_back({{"path", path}, {"kind", "homebrew"}, {"id", app.id}, {"name", app.name}, {"version", app.inside}, {"size", bytes(path)}, {"why", ""},
                     {"icon", exists(icon) ? "file://" + icon : ""}, {"installed", store.installed(app) && !update}, {"update", update}});
    }

    return out;
  }

  // Everything below only takes a path that one of the lists above has given out.
  bool install(Installer &store, const std::string &path) {
    const auto found = zips.find(path);
    return found != zips.end() && store.install_file(found->second);
  }

  // After it was installed. Only from a drive.
  std::string wipe(const std::string &path) {
    const One one = find(on_drives(), path);
    return one.path.empty() && !zips.count(path) ? "gone" : unlink(path.c_str()) ? "full" : "";
  }

  // shortcut: the menu waits while it is copied, which is fine for payloads (64 MB at most).
  std::string add(const std::string &path) {
    const One one = find(on_drives(), path);
    std::string data;

    if (one.path.empty())
      return "gone";
    if (!one.why.empty())
      return one.why;
    if (!has_room(own.substr(0, own.rfind('/')), one.size))
      return "space";
    if ((data = read_file(path, LARGEST)).size() != one.size)
      return "gone";

    mkdir(own.c_str(), 0777);
    return write_file(own + "/" + path.substr(path.rfind('/') + 1), data) ? "" : "full";
  }

  // On its own thread: reading from a slow drive and starting take a moment.
  std::string start(const std::string &path) {
    const One one = find(everywhere(), path);

    if (one.path.empty())
      return "gone";
    if (!one.why.empty())
      return one.why;
    if (running(one, programs()) > 0)
      return "";

    {
      std::lock_guard<std::mutex> guard(lock);

      if (!starting.empty())
        return "busy";
      starting = path, failed = "";
    }

    std::thread([this, one] {
      const std::string text = read_file(one.path, LARGEST), name = one.path.substr(one.path.rfind('/') + 1);
      std::vector<uint8_t> data(text.begin(), text.end());
      const int pid = data.size() == one.size ? spawn(name, data) : 0;
      int64_t born = 0;

      usleep(1500000); // many do their work at once and end
      for (const Program &program : programs())
        if (program.pid == pid)
          born = program.born;
      if (log)
        log(name + (pid < 1 ? " could not be started" : born ? " is running" : " ran and ended"));

      std::lock_guard<std::mutex> guard(lock);
      if (pid > 0 && born)
        started[one.path] = {pid, born};
      failed = pid < 1 ? one.path : "", starting = "";
    }).detach();

    return "";
  }

  std::string stop(const std::string &path) {
    const One one = find(everywhere(), path);

    if (one.path.empty() || !one.why.empty())
      return one.path.empty() ? "gone" : one.why;

    for (const bool hard : {false, true}) {
      const int pid = running(one, programs());

      if (pid < 1)
        return "";
      end(pid, hard);
      for (int i = 0; i < patience && running(one, programs()) == pid; ++i)
        usleep(100000);
    }

    return running(one, programs()) > 0 ? "stuck" : "";
  }

  // Payload Manager keeps each one in a folder with notes, and names them in two lists.
  std::string remove(const std::string &path) {
    const One one = find(here(), path);

    if (one.path.empty())
      return "gone";
    if (one.slot.empty())
      return unlink(path.c_str()) ? "full" : "";

    remove_all(manager + "/payloads/" + one.slot);
    for (const char *name : {"/autoload.txt", "/favorites.txt"})
      if (const std::string text = read_file(manager + name, 65536); !text.empty()) {
        std::string left;

        for (size_t at = 0; at < text.size();) {
          const size_t end = std::min(text.find('\n', at), text.size() - 1);
          const std::string line = text.substr(at, end + 1 - at);

          if (line.substr(0, line.find_last_not_of("\r\n ") + 1) != one.slot)
            left += line;
          at = end + 1;
        }
        if (left != text)
          write_file(manager + name, left);
      }

    return exists(path) ? "full" : "";
  }

private:
  static constexpr uint64_t LARGEST = 64 << 20;

  struct One {
    std::string path, name, version, why, slot; // slot: "repo/nanodns@..." when it is Payload Manager's
    uint64_t size = 0;
    bool usb = false;
  };

  std::mutex lock; // for the three below
  std::map<std::string, std::pair<int, int64_t>> started;
  std::string starting, failed;
  std::map<std::string, App> zips; // the last ones found

  static uint64_t bytes(const std::string &path) {
    struct stat info;
    return stat(path.c_str(), &info) || !S_ISREG(info.st_mode) ? 0 : (uint64_t)info.st_size;
  }

  // A 64-bit program for the processor of the PS5, so no game of an emulator.
  static One payload(const std::string &path) {
    const std::string head = read_file(path, 20).substr(0, 20), file = path.substr(path.rfind('/') + 1);
    const uint64_t size = bytes(path);

    if (head.size() < 20 || !head.starts_with("\x7f" "ELF\x02") || head[18] != 0x3e || head[19] || size > LARGEST)
      return {};

    One one{path, file.substr(0, file.size() - 4), "", clashes(plain_name(file)), ""};
    one.size = size;
    return one;
  }

  static One find(const std::vector<One> &all, const std::string &path) {
    for (const One &one : all)
      if (one.path == path)
        return one;

    return {};
  }

  static bool ends(const std::string &name, const std::string &with) {
    return name.size() > with.size() && std::equal(with.begin(), with.end(), name.end() - (ptrdiff_t)with.size(), [](char a, char b) { return a == tolower((unsigned char)b); });
  }

  std::vector<One> here() const {
    std::vector<One> all;

    for (const std::string &name : names_in(own))
      if (const One one = payload(own + "/" + name); ends(name, ".elf") && !one.path.empty())
        all.push_back(one);

    for (const char *kind : {"repo/", "local/"})
      for (const std::string &slot : names_in(manager + "/payloads/" + kind)) {
        const std::string folder = manager + "/payloads/" + kind + slot;

        for (const std::string &name : names_in(folder))
          if (One one = payload(folder + "/" + name); ends(name, ".elf") && !one.path.empty()) {
            const nlohmann::json notes = nlohmann::json::parse(read_file(folder + "/meta.json", 65536), nullptr, false);

            one.slot = kind + slot, one.version = text_of(notes, "version");
            if (const std::string title = text_of(notes, "name"); !title.empty())
              one.name = title, one.why = one.why.empty() ? clashes(plain_name(title)) : one.why;
            all.push_back(one);
          }
      }

    return all;
  }

  // In the main folder of every drive and in the folders there, like the packages. Folders with an app are left alone.
  std::vector<std::string> files(const std::string &kind) const {
    std::vector<std::string> out;

    for (const std::string &drive : drives())
      for (const std::string &name : names_in(drive)) {
        const std::string path = drive + "/" + name;
        struct stat info;

        if (stat(path.c_str(), &info))
          continue;
        if (!S_ISDIR(info.st_mode)) {
          if (ends(name, kind))
            out.push_back(path);
        } else if (!exists(path + "/eboot.bin") && !exists(path + "/sce_sys"))
          for (const std::string &inside : names_in(path))
            if (ends(inside, kind) && bytes(path + "/" + inside))
              out.push_back(path + "/" + inside);
      }

    return out;
  }

  std::vector<One> on_drives() const {
    std::vector<One> all;

    for (const std::string &path : files(".elf"))
      if (One one = payload(path); !one.path.empty())
        one.usb = true, all.push_back(one);

    return all;
  }

  std::vector<One> everywhere() const {
    std::vector<One> all = here();
    const std::vector<One> more = on_drives();

    all.insert(all.end(), more.begin(), more.end());
    return all;
  }

  static bool added(const std::vector<One> &mine, const One &one) {
    return std::any_of(mine.begin(), mine.end(), [&](const One &other) {
      return !other.usb && other.size == one.size && other.path.substr(other.path.rfind('/')) == one.path.substr(one.path.rfind('/'));
    });
  }

  // The one we started, or a program with its name: Payload Manager may have started it. 0 when there is none.
  int running(const One &one, const std::vector<Program> &now) {
    const std::string file = plain_name(one.path.substr(one.path.rfind('/') + 1)), title = plain_name(one.name);

    std::lock_guard<std::mutex> guard(lock);
    const auto known = started.find(one.path);

    for (const Program &program : now) {
      if (known != started.end() && program.pid == known->second.first && program.born == known->second.second)
        return program.pid;
      if (!program.app.empty())
        continue;

      for (const std::string &name : {program.name, program.other}) {
        const std::string plain = plain_name(name);

        // "payload" is what a loader calls everything. The system cuts names off after 19 letters.
        if (!plain.empty() && plain != "payload" && (plain == file || plain == title || (name.size() >= 19 && file.starts_with(plain))))
          return program.pid;
      }
    }

    return 0;
  }
};
