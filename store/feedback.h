// Which apps of ours were used, what people said about them, and which versions they left. All of it
// stays on this PS5, in one file. No PS5 parts in here, so it is tested on the PC.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include "installer.h"

// Off until there is a server the answers go to. Then nothing about used apps is noted either.
constexpr bool ASK = false;

class Feedback {
public:
  using Versions = std::map<std::string, std::string>; // app -> the version that is installed

  static constexpr int MINUTES = 5;           // open for this long in all before we ask
  static constexpr int64_t WEEK = 7 * 86400;  // between two questions, about whatever app

  Feedback(const std::string &file, const std::string &firmware) : path(file), firmware(firmware) {
    all = nlohmann::json::parse(read_file(path, 1 << 20), nullptr, false);

    if (!fine())
      all = {{"last", 0}, {"apps", nlohmann::json::object()}, {"answers", nlohmann::json::array()}};
  }

  // Called once a minute with the apps that are open.
  void minute(const Versions &open) {
    std::lock_guard<std::mutex> guard(lock);

    for (const auto &[id, version] : open) {
      nlohmann::json &app = of(id, version);

      if (!app["used"].get<bool>() && ++minutes[id + " " + version] >= MINUTES) {
        app["used"] = true;
        save();
      }
    }
  }

  // The app to ask about now, "" for none. Showing the question is what counts, so it is noted here.
  std::string question(const Versions &installed, int64_t now) {
    std::lock_guard<std::mutex> guard(lock);
    const int64_t last = all["last"].get<int64_t>();
    std::string best;

    // The clock was set back: count from now, or it could take years.
    if (last > now) {
      all["last"] = now;
      save();
      return "";
    }

    if (last && now - last < WEEK)
      return "";

    for (const auto &[id, version] : installed) {
      const nlohmann::json &app = of(id, version);

      if (app["used"].get<bool>() && !app["asked"].get<bool>() &&
          (best.empty() || app["last"].get<int64_t>() < all["apps"][best]["last"].get<int64_t>()))
        best = id;
    }

    if (!best.empty()) {
      all["apps"][best]["asked"] = true;
      all["apps"][best]["last"] = all["last"] = now;
      save();
    }

    return best;
  }

  // The last answer about a version counts.
  void answer(const std::string &id, const std::string &version, bool works) {
    std::lock_guard<std::mutex> guard(lock);
    nlohmann::json kept = nlohmann::json::array();

    for (const nlohmann::json &one : all["answers"])
      if (one.value("app", "") != id || one.value("version", "") != version)
        kept.push_back(one);

    kept.push_back({{"app", id}, {"version", version}, {"firmware", firmware}, {"works", works}});
    all["answers"] = kept;
    save();
  }

  // They went back from this version, so it isn't offered as an update anymore.
  void leave(const std::string &id, const std::string &version) {
    std::lock_guard<std::mutex> guard(lock);
    of(id, version)["left"] = version;
    save();
  }

  bool left(const std::string &id, const std::string &version) {
    std::lock_guard<std::mutex> guard(lock);
    const auto app = all["apps"].find(id);
    return app != all["apps"].end() && (*app)["left"] == version;
  }

private:
  const std::string path, firmware;
  std::mutex lock;
  nlohmann::json all;
  std::map<std::string, int> minutes;

  // The PS5 build has no exceptions, so a file with something odd in it is not used at all.
  bool fine() const {
    if (!all.is_object() || !all.contains("last") || !all["last"].is_number_integer() || !all.contains("apps") ||
        !all["apps"].is_object() || !all.contains("answers") || !all["answers"].is_array())
      return false;

    for (const nlohmann::json &app : all["apps"])
      for (const auto &[name, kind] : std::map<std::string, std::string>{{"version", "string"}, {"used", "boolean"}, {"asked", "boolean"}, {"last", "number"}, {"left", "string"}})
        if (!app.is_object() || !app.contains(name) || app[name].type_name() != kind)
          return false;
    for (const nlohmann::json &one : all["answers"])
      if (!one.is_object() || !one.contains("app") || !one["app"].is_string() || !one.contains("version") || !one["version"].is_string())
        return false;

    return true;
  }

  // What we know about an app. Another version starts over, except when it was last asked about and what was left.
  nlohmann::json &of(const std::string &id, const std::string &version) {
    nlohmann::json &app = all["apps"][id];

    if (app.is_null())
      app = {{"last", 0}, {"left", ""}};
    if (!app.contains("version") || app["version"] != version)
      app["version"] = version, app["used"] = false, app["asked"] = false;

    return app;
  }

  void save() const { write_file(path, all.dump(-1, ' ', false, nlohmann::json::error_handler_t::replace)); }
};
