// Unpacks the app folder in a homebrew .zip: the folder named after the app's ID, or else the only one, with
// eboot.bin and sce_sys/param.json in it. It can lie deeper in the zip and have a readme next to it, and only
// its own files are written. A zip without one, or with a strange path anywhere, is refused before that.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include "miniz.h"

#include <algorithm>
#include <atomic>
#include <cstdint>
#include <functional>
#include <map>
#include <mutex>
#include <set>
#include <string>
#include <string_view>
#include <thread>
#include <vector>

#include <fcntl.h>
#include <sys/stat.h>
#include <sys/statvfs.h>

// No "..", no empty part, no absolute path.
inline bool clean_path(std::string_view path) {
  if (path.ends_with('/'))
    path.remove_suffix(1);

  for (;;) {
    const size_t slash = path.find('/');
    const std::string_view part = path.substr(0, slash);

    if (part.empty() || part == "." || part == ".." ||
        part.find_first_of(std::string_view("\\:\0", 3)) != part.npos)
      return false;

    if (slash == path.npos)
      return true;

    path.remove_prefix(slash + 1);
  }
}

inline bool has_room(const std::string &folder, uint64_t bytes) {
  struct statvfs disk;

  // Some room stays free for the PS5 itself.
  return !statvfs(folder.c_str(), &disk) &&
         uint64_t(disk.f_bavail) * disk.f_frsize > bytes + (200u << 20);
}

// Calls `work` with every number below `count`, on 8 threads. Making or deleting a file keeps the
// PS5 waiting about 3 ms, whatever its size, so apps with thousands of files need this.
inline void side_by_side(size_t count, const std::function<void(size_t)> &work) {
  std::atomic<size_t> next = 0;
  std::vector<std::thread> threads;

  for (size_t i = 0; i < std::min<size_t>(count, 8); ++i)
    threads.emplace_back([&] {
      for (size_t at; (at = next++) < count;)
        work(at);
    });

  for (std::thread &one : threads)
    one.join();
}

// Unpacks into `folder`, which must exist and be empty. Returns "", or in one word what went wrong:
// "broken", "space" or "stopped". `progress` gets the bytes done and in total; false stops it.
// shortcut: progress moves once per file; report inside a file when an app has one huge one.
inline std::string unpack_app(const std::string &zip_path, const std::string &id,
                              const std::string &folder,
                              const std::function<bool(uint64_t, uint64_t)> &progress = nullptr) {
  mz_zip_archive zip{};

  if (!mz_zip_reader_init_file(&zip, zip_path.c_str(), 0))
    return "broken";

  const mz_uint count = mz_zip_reader_get_num_files(&zip);
  std::vector<std::string> names;
  std::string problem, made;
  std::vector<uint64_t> sizes;
  uint64_t done = 0, total = 0;
  std::set<std::string> all;

  for (mz_uint i = 0; i < count && problem.empty(); ++i) {
    mz_zip_archive_file_stat entry;

    if (!mz_zip_reader_file_stat(&zip, i, &entry) || !entry.m_is_supported ||
        entry.m_is_encrypted || !clean_path(entry.m_filename))
      problem = "broken";
    else {
      names.push_back(entry.m_filename);
      sizes.push_back(entry.m_uncomp_size);
      all.insert(entry.m_filename);
    }
  }

  std::vector<std::string> named, others; // places of app folders, with a / at the end
  const std::string program = "/eboot.bin";

  for (const std::string &name : all)
    if (const std::string place = name.substr(0, name.rfind('/') + 1);
        name.ends_with(program) && all.contains(place + "sce_sys/param.json"))
      (("/" + place).ends_with("/" + id + "/") ? named : others).push_back(place);

  const std::vector<std::string> &tops = named.empty() ? others : named;

  if (problem.empty() && tops.size() != 1)
    problem = "broken";

  const std::string top = tops.empty() ? "" : tops[0];

  // From here on "" is a file that isn't the app's.
  for (size_t i = 0; i < names.size(); ++i) {
    names[i] = names[i].starts_with(top) ? id + "/" + names[i].substr(top.size()) : "";
    total += names[i].empty() ? 0 : sizes[i];
  }

  if (problem.empty() && !has_room(folder, total))
    problem = "space";

  std::map<std::string, std::vector<mz_uint>> folders;
  std::vector<mz_uint> queue;
  size_t files = 0;

  for (mz_uint i = 0; i < names.size() && problem.empty(); ++i) {
    if (names[i].empty())
      continue;

    const std::string target = folder + "/" + names[i];

    // Not every zip lists its folders. Files of one folder mostly follow each other.
    const std::string parent = target.substr(0, target.rfind('/'));

    for (size_t slash = folder.size() + 1;
         parent != made && (slash = target.find('/', slash)) != target.npos;
         ++slash) {
      mkdir(target.substr(0, slash).c_str(), 0777);
      chmod(target.substr(0, slash).c_str(), 0777);
    }

    made = parent;

    if (!target.ends_with('/')) {
      folders[parent].push_back(i);
      ++files;
    }
  }

  mz_zip_reader_end(&zip);

  // New files in the same folder wait for each other, so the folders take turns.
  for (size_t turn = 0; queue.size() < files; ++turn)
    for (const auto &[name, inside] : folders)
      if (turn < inside.size())
        queue.push_back(inside[turn]);

  // Threads can't share a reader. Opening one for every file would be slow, so they are kept.
  struct Reader {
    mz_zip_archive zip{};
    std::vector<char> buffer = std::vector<char>(1024 * 1024);
  };

  std::mutex mutex; // for `problem`, `done`, `spare` and `progress`
  std::vector<Reader *> spare;

  side_by_side(queue.size(), [&](size_t at) {
    const mz_uint i = queue[at];
    Reader *reader = nullptr;

    {
      const std::lock_guard lock(mutex);

      if (!problem.empty())
        return;
      if (!spare.empty()) {
        reader = spare.back();
        spare.pop_back();
      }
    }

    if (!reader) {
      reader = new Reader;
      mz_zip_reader_init_file(&reader->zip, zip_path.c_str(), 0); // if it fails, so does the next step
    }

    // Two files with one name are refused. The PS5 saves small pieces 7 times slower than big ones,
    // so they are collected first.
    const int made_file = open((folder + "/" + names[i]).c_str(), O_WRONLY | O_CREAT | O_EXCL, 0777);
    FILE *file = made_file < 0 ? nullptr : fdopen(made_file, "wb");

    if (file)
      setvbuf(file, reader->buffer.data(), _IOFBF, reader->buffer.size());

    // This also checks the file's own checksum.
    bool whole = file && mz_zip_reader_extract_to_cfile(&reader->zip, i, file, 0);

    if (file && fclose(file))
      whole = false;

    const std::lock_guard lock(mutex);

    spare.push_back(reader);
    done += sizes[i];

    if (!problem.empty())
      return;
    if (!whole)
      problem = "broken";
    else if (progress && !progress(done, total))
      problem = "stopped";
  });

  for (Reader *reader : spare) {
    mz_zip_reader_end(&reader->zip);
    delete reader;
  }

  return problem;
}
