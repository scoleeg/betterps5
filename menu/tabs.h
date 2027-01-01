#pragma once
// Where you moved each app, the switches of our Settings, what the Store button opens and the background, kept as {"PPSA99361": "games", "tools": "on", "shop": "PPSA99000", "background": "pink"}.
#include <cstdio>
#include <cstring>
#include "json.h"
#include <string>

inline bool is_title_id(const char *id) {
  return strlen(id) == 9 && strspn(id, "ABCDEFGHIJKLMNOPQRSTUVWXYZ") == 4 && strspn(id + 4, "0123456789") == 5;
}

// What to save after "PPSA99361 games" came from the menu ("auto": back where it started). Empty when that is not a move.
inline std::string tabs_with_move(const std::string &saved, const std::string &move) {
  char id[11] = {}, tab[16] = {}, rest = 0;

  if (sscanf(move.c_str(), "%10s %15s %c", id, tab, &rest) != 2)
    return {};

  bool known = false;

  if (!strcmp(id, "tools") || !strcmp(id, "filenames") || !strcmp(id, "tidy"))
    known = !strcmp(tab, "on") || !strcmp(tab, "off");
  else if (!strcmp(id, "shop"))
    known = is_title_id(tab) || !strcmp(tab, "auto");
  else if (!strcmp(id, "background"))
    for (const char *name : {"blue", "purple", "pink", "red", "orange", "green", "gray", "auto"})  // COLOURS in look.js; "auto" is the first there
      known = known || !strcmp(tab, name);
  else if (is_title_id(id))
    for (const char *name : {"games", "homebrew", "media", "emulators", "hidden", "auto"})
      known = known || !strcmp(tab, name);

  if (!known)
    return {};

  nlohmann::json tabs = nlohmann::json::parse(saved, nullptr, false);

  if (!tabs.is_object())
    tabs = nlohmann::json::object();

  if (!strcmp(tab, "auto"))
    tabs.erase(id);
  else
    tabs[id] = tab;

  return tabs.dump(2) + "\n";
}
