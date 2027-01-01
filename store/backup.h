// Our settings on a USB drive and back, and our logs for when someone asks for help.
// No PS5 parts in here, so it is tested on the PC. drive: "/mnt/usb0", "" when there is none.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include "care.h"

inline std::string said(const std::string &why) {
  return nlohmann::json{{"ok", why.empty()}, {"why", why}}.dump();
}

// tabs: the menu's own file, with where the apps are and what was chosen in our Settings.
inline std::string back_up(const std::string &drive, const std::string &tabs, Care &care) {
  if (drive.empty())
    return said("no_drive");

  const nlohmann::json menu = nlohmann::json::parse(read_file(tabs, 1 << 20), nullptr, false);

  mkdir((drive + "/BetterPS5-backup").c_str(), 0777);
  return said(write_file(drive + "/BetterPS5-backup/settings.json", nlohmann::json{
    {"betterps5", 1}, {"menu", menu.is_object() ? menu : nlohmann::json::object()}, {"helper", nlohmann::json::parse(care.status())}}.dump(2)) ? "" : "full");
}

// The switches of ours are set here. The menu gets its part back and saves it itself, after looking at every line.
inline std::string restore(const std::string &drive, Care &care) {
  if (drive.empty())
    return said("no_drive");

  const std::string text = read_file(drive + "/BetterPS5-backup/settings.json", 1 << 20);

  if (text.empty())
    return said("no_backup");

  const nlohmann::json saved = nlohmann::json::parse(text, nullptr, false);

  if (!saved.is_object() || !saved.contains("betterps5") || !saved.contains("menu") || !saved["menu"].is_object())
    return said("broken");

  if (saved.contains("helper") && saved["helper"].is_object())
    for (const auto &[what, on] : saved["helper"].items())
      if (on.is_boolean())
        care.turn(what, on.get<bool>());

  return nlohmann::json{{"ok", true}, {"menu", saved["menu"]}}.dump();
}

// from: folders whose files are copied, and single files. Each under its own name.
inline std::string save_logs(const std::string &drive, const std::vector<std::string> &from) {
  if (drive.empty())
    return said("no_drive");

  const std::string to = drive + "/BetterPS5-logs/";
  std::vector<std::string> files, folders;
  bool fine = true;

  for (const std::string &one : from)
    list_all(one, files, folders);

  mkdir(to.c_str(), 0777);

  for (const std::string &file : files)
    fine = write_file(to + file.substr(file.rfind('/') + 1), read_file(file, 32 << 20)) && fine;

  return said(fine ? "" : "full");
}
