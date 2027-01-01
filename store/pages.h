// Apps on this PS5 that aren't on our list, and the GitHub page each one gets its updates from (pages.json).
// The menu asks GitHub, because only there the PS5 checks who answers. It tells us which file and the checksum
// GitHub has for it, and the installer refuses anything else. No PS5 parts in here, so it is tested on the PC.
// For each app: page, pick (what its file is called, for the menu), checked (when), name, newest, older, and
//   have: the checksum of the file that is installed, "" when it isn't the newest one and we can't tell which.
//   left: the version they went back from. from: the app this one came from, until it is installed.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include "list.h"

#include <ctime>

class Pages {
public:
  const std::string site; // where every file has to come from

  Pages(const std::string &saved, const std::string &from) : site(from), file(saved) {
    const nlohmann::json read = nlohmann::json::parse(read_file(file, 4 << 20), nullptr, false);

    if (read.is_object())
      for (const auto &[id, one] : read.items())
        if (good_id(id) && usable(one, "newest") && !one.contains("from")) // that one never got here
          all[id] = one;
  }

  // What the menu shows: every app in our folder that isn't on the list, and one that is on its way.
  nlohmann::json others(const Installer &store, const List &list) {
    std::lock_guard<std::mutex> guard(lock);
    nlohmann::json out = nlohmann::json::array();
    std::set<std::string> ids;

    for (const std::string &name : names_in(store.homebrew))
      ids.insert(name);
    for (const auto &[id, one] : all.items())
      if (one.contains("from"))
        ids.insert(id);

    for (const std::string &id : ids) {
      const std::string folder = store.homebrew + "/" + id;
      const nlohmann::json info = nlohmann::json::parse(read_file(folder + "/sce_sys/param.json", 65536), nullptr, false);
      const bool paged = all.contains(id);

      if (!good_id(id) || listed(list, id) || (!paged && text_of(info, "titleId") != id))
        continue;

      const nlohmann::json none = nlohmann::json::object(), &page = paged ? all[id] : none;
      const std::string inside = store.version({id, "", "", "", ""}), art = folder + "/sce_sys/pic0.png";
      nlohmann::json one = {{"id", id}, {"name", app_title(info, text_of(page, "name").empty() ? id : text_of(page, "name"))}, {"version", inside}, {"icon", picture(folder + "/sce_sys/icon0.png")},
                            {"art", picture(art)}, {"page", text_of(page, "page")}, {"pick", text_of(page, "pick")}, {"checked", number_of(page, "checked")}, {"news", ""}, {"size", 0},
                            {"installed", exists(folder)}, {"ours", store.ours({id, "", "", "", ""})}, {"update", false}, {"back", false}, {"gone_back", false}, {"older", nullptr}};

      if (paged) {
        const App app = app_of(id);

        one["version"] = text_of(page["newest"], "tag"), one["news"] = text_of(page["newest"], "news"), one["size"] = app.size;
        if (!app.older.empty())
          one["older"] = {{"version", text_of(page["older"], "tag")}};
        one["update"] = store.ours(app) && have_(id) != app.sha256 && text_of(page, "left") != app.sha256;
        one["gone_back"] = store.ours(app) && have_(id) != app.sha256 && text_of(page, "left") == app.sha256;
        one["back"] = store.ours(app) && have_(id) == app.sha256 && !app.older.empty();
      }

      out.push_back(one);
    }

    return out;
  }

  // For the installer. An app that is on our list now gets its updates from there.
  std::vector<App> apps(const List &list) {
    std::lock_guard<std::mutex> guard(lock);
    std::vector<App> out;

    for (const auto &[id, one] : all.items())
      if (!listed(list, id))
        out.push_back(app_of(id));

    return out;
  }

  std::string have(const std::string &id) {
    std::lock_guard<std::mutex> guard(lock);
    return have_(id);
  }

  bool left(const App &app) {
    std::lock_guard<std::mutex> guard(lock);
    return all.contains(app.id) && text_of(all[app.id], "left") == app.sha256;
  }

  // Saves what the menu found on a page: a new one, or what is newest there today. inside: the installed version.
  std::string keep(const std::string &id, const std::string &text, const std::string &inside) {
    std::lock_guard<std::mutex> guard(lock);
    const nlohmann::json said = nlohmann::json::parse(text, nullptr, false);

    if (!good_id(id) || !said.is_object() || !usable(said, "newest"))
      return "broken";

    nlohmann::json one = {{"page", text_of(said, "page")}, {"pick", text_of(said, "pick").substr(0, 300)}, {"newest", part(said["newest"])}, {"checked", (uint64_t)time(nullptr)}, {"have", ""}, {"left", ""}};

    if (usable(said, "older"))
      one["older"] = part(said["older"]);

    // We don't know where the installed one came from. Its version tells if the page has a newer one.
    if (all.contains(id) && text_of(all[id], "page") == text_of(one, "page"))
      one["have"] = have_(id), one["left"] = text_of(all[id], "left");
    else if (!newer(number_in(text_of(one["newest"], "tag")), inside))
      one["have"] = text_of(one["newest"], "sha256");

    return change(id, one);
  }

  std::string drop(const std::string &id) {
    std::lock_guard<std::mutex> guard(lock);
    return change(id, nullptr);
  }

  // The download turned out to be another app, and they want it anyway: next to the old one, which keeps its
  // page until the new one is there.
  std::string accept(const std::string &old, const std::string &id, const std::string &name) {
    std::lock_guard<std::mutex> guard(lock);

    if (!all.contains(old) || !good_id(id) || old == id)
      return "gone";

    nlohmann::json one = all[old];
    one["from"] = old, one["name"] = name, one["have"] = one["left"] = "";
    return change(id, one);
  }

  // The installer is done with an app. kind: install, update, back or remove.
  void landed(const App &app, const std::string &kind) {
    std::lock_guard<std::mutex> guard(lock);

    if (!all.contains(app.id))
      return;
    if (kind == "remove")
      return (void)change(app.id, nullptr);

    nlohmann::json one = all[app.id];
    const std::string from = text_of(one, "from");

    one["have"] = app.sha256, one["left"] = kind == "back" ? text_of(one["newest"], "sha256") : "";
    one.erase("from");
    if (!from.empty())
      all.erase(from);
    change(app.id, one);
  }

private:
  const std::string file;
  std::mutex lock; // the installer has its own thread
  nlohmann::json all = nlohmann::json::object();

  static bool listed(const List &list, const std::string &id) {
    return std::any_of(list.apps.begin(), list.apps.end(), [&](const App &app) { return app.id == id; });
  }

  // The PS5 keeps showing the old picture when only the file changes, so its time is in the address.
  static std::string picture(const std::string &path) {
    struct stat info;
    return stat(path.c_str(), &info) ? "" : "file://" + path + "?" + std::to_string((int64_t)info.st_mtime);
  }

  // "v1.2.0" is 1.2.0, "PS5-v3" is 3: the first number with a point, or else the last number.
  static std::string number_in(const std::string &tag) {
    std::string last;

    for (size_t at = 0; (at = tag.find_first_of("0123456789", at)) != tag.npos;) {
      const size_t end = std::min(tag.find_first_not_of("0123456789.", at), tag.size());

      last = tag.substr(at, end - at), at = end;
      if (last.find('.') != last.npos)
        break;
    }

    return last;
  }

  // one: page, and the file under `name`. Only a file from that very page, and nothing odd in its address.
  bool usable(const nlohmann::json &one, const char *name) const {
    const std::string page = text_of(one, "page");
    const auto file = one.find(name);
    const size_t slash = page.find('/');

    if (file == one.end() || !file->is_object() || slash == page.npos || !slash || slash + 1 == page.size() || page.find('/', slash + 1) != page.npos ||
        page.find("..") != page.npos || page.size() > 150 ||
        page.find_first_not_of("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._-/") != page.npos)
      return false;

    const std::string url = text_of(*file, "url");

    return url.starts_with(site + page + "/releases/download/") && url.size() < 1000 && url.find("..") == url.npos &&
           std::all_of(url.begin(), url.end(), [](char c) { return c > ' ' && c < 127; }) && good_sum(text_of(*file, "sha256")) && number_of(*file, "size");
  }

  static nlohmann::json part(const nlohmann::json &file) {
    return {{"tag", text_of(file, "tag").substr(0, 100)}, {"news", text_of(file, "news").substr(0, 4000)}, {"url", text_of(file, "url")}, {"sha256", text_of(file, "sha256")}, {"size", number_of(file, "size")}};
  }

  App app_of(const std::string &id) const {
    const nlohmann::json &one = all[id];
    const auto file = [&](const char *name) {
      const nlohmann::json &from = one[name];
      App app{id, text_of(one, "page"), text_of(from, "url"), text_of(from, "sha256"), "", number_of(from, "size"), 0};
      app.page = true;
      return app;
    };
    App app = file("newest");

    if (usable(one, "older"))
      app.older = {file("older")};

    return app;
  }

  std::string have_(const std::string &id) const { return all.contains(id) ? text_of(all[id], "have") : ""; }

  // null takes it out. Nothing changes when it can't be saved.
  std::string change(const std::string &id, const nlohmann::json &one) {
    nlohmann::json next = all;

    if (one.is_null())
      next.erase(id);
    else
      next[id] = one;
    if (!write_file(file, next.dump(1, ' ', false, nlohmann::json::error_handler_t::replace)))
      return "full";

    all = next;
    return "";
  }
};
