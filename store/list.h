// Our list of apps, as in apps.json. The menu shows all of it, the installer needs a few parts.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include "installer.h"
#include "json.h"


// "" when it isn't there or isn't a text. The PS5 build has no exceptions, so nothing may throw.
inline std::string text_of(const nlohmann::json &app, const char *name) {
  const auto found = app.is_object() ? app.find(name) : app.end();
  return app.is_object() && found != app.end() && found->is_string() ? found->get<std::string>() : "";
}

inline uint64_t number_of(const nlohmann::json &app, const char *name) {
  const auto found = app.is_object() ? app.find(name) : app.end();
  return app.is_object() && found != app.end() && found->is_number_unsigned() ? found->get<uint64_t>() : 0;
}

// What an app calls itself in its own param.json.
inline std::string app_title(const nlohmann::json &info, const std::string &otherwise) {
  const auto names = info.is_object() ? info.find("localizedParameters") : info.end();

  if (!info.is_object() || names == info.end() || !names->is_object())
    return otherwise;

  const auto own = names->find(text_of(*names, "defaultLanguage"));
  const std::string name = own != names->end() && own->is_object() ? text_of(*own, "titleName") : "";
  return name.empty() ? otherwise : name;
}

struct List {
  nlohmann::json all = nlohmann::json::object();
  std::vector<App> apps;
  uint64_t number = 0; // goes up with every list we publish

  // An app with something wrong is left out. Its ID becomes a folder name, so that is checked too.
  explicit List(const std::string &text) {
    nlohmann::json read = nlohmann::json::parse(text, nullptr, false);

    if (!read.is_object() || !read.contains("apps") || !read["apps"].is_array())
      return;

    nlohmann::json good = nlohmann::json::array();

    for (nlohmann::json &one : read["apps"]) {
      if (!one.is_object())
        continue;

      const std::string id = text_of(one, "id"), name = text_of(one, "name");
      const auto file = [&](const nlohmann::json &from) {
        return App{id, name, text_of(from, "url"), text_of(from, "sha256"), text_of(from, "inside"), number_of(from, "size"), number_of(from, "disk")};
      };
      const auto usable = [](const App &app) {
        return app.url.starts_with("https://") && good_sum(app.sha256) && app.size;
      };
      App app = file(one);

      if (!good_id(id) || name.empty() || !usable(app))
        continue;
      if (one.contains("older") && one["older"].is_object() && usable(file(one["older"])))
        app.older = {file(one["older"])};

      apps.push_back(app);
      good.push_back(one);
    }

    number = number_of(read, "number");
    read["apps"] = good;
    all = read;
  }

  // others: what pages.h knows. ask: the app to ask about, or "".
  std::string answer(const Installer &store, const nlohmann::json &others, const std::string &ask = "") const {
    nlohmann::json out = all;

    for (size_t i = 0; i < apps.size(); ++i) {
      nlohmann::json &one = out["apps"][i];

      one["installed"] = store.installed(apps[i]);
      one["ours"] = store.ours(apps[i]);
      one["update"] = store.outdated(apps[i]);
      one["back"] = store.can_go_back(apps[i]);
      one["gone_back"] = store.gone_back(apps[i]);
    }

    out["free"] = store.room();
    out["ask"] = ask;
    out["others"] = others;

    return out.dump(-1, ' ', false, nlohmann::json::error_handler_t::replace);
  }
};
