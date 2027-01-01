// What the test for other firmwares looks for and writes down. No console calls, so report_test.cpp runs on a PC.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once

#include "guard.h"

#include <cctype>
#include <cstdint>
#include <set>
#include <string>
#include <string_view>
#include <vector>

// BetterPS5 doesn't start there, so the test only reads Sony's files.
inline bool only_look(uint32_t firmware) {
  return firmware >= 0x0403 && firmware < kLowest;
}

// nexHEN's capture.js tells the old kind of menu by the same name.
inline bool old_kind(std::string_view text) {
  return text.find("__haul_application") != text.npos;
}

// The names our menu (menu/look.js) needs in Sony's own apps. All of them are in the files of 14.42. Names the menu only puts
// together while it runs, like selected0, are not in any file.
struct SonyApp {
  const char *id, *what;
  std::vector<std::string_view> names;
};

inline const std::vector<SonyApp> &sony_apps() {
  static const std::vector<SonyApp> apps = {
      {"NPXS40002", "home screen",
       {"experienceTitle", "focusContainer", "strandContainer", "optionsMenuStyle", "experienceSwitcherWrapper", "spaceSwitcherWrapper", "homeContainer",
        "EXPERIENCE_SIZE", "SCALED_EXP_SIZE", "MINIMIZED_EXP_MARGIN_TOP", "VERTICAL_HEIGHT_CHANGE", "tile-item-focus-layer", "space-switcher", "home-system", "system-search", "system-settings",
        "experience-switcher-focus-layer", "focused-item-", "focusCustomSettings", "HubCache", "hubStyles", "hubUrl", "focusLayerName", "animatedStyles", "spaceIds", "textBySpaceId",
        "accessibilityLabelsBySpaceId", "fetchExperienceOptionsByTitleId", "useKeepInHome", "useExperienceOptionsMenu", "onOptionsKeyDown", "useSpaceFocus", "focusSpaceDefaultPosition",
        "findSelectedExperienceId", "AppBrowseItemAccessor", "filterTypeDispLocationExperienceSwitcher", "SceneControl", "setBackground", "lastFocusTitleId",
        "VshNMApplicationMessageRouterModule", "VshNMApplicationLinkingPSModule", "FocusLayerPS", "contextItems"}},
      {"NPXS40033", "game page",
       {"coverContainer", "highlightSection", "hubsdk-content-view", "overflow-button", "isStandaloneMode", "isHubFocused", "edgeFade", "wrapper-friends-tile", "wrapper-trophy-tile", "posterFocusLayer"}},
      {"NPXS40016", "media page", {"hubsdk-content-view", "isStandaloneMode", "isHubFocused"}},
      {"NPXS40071", "game library", {"AppBrowseItemAccessor", "filterTypeDispLocationLibrary", "filterTypeDispLocationSpace", "getTotalCount", "contextItems", "queryParams"}},
      {"NPXS40008", "PS5 Settings", {"SceneControl", "setBackground", "AppState"}}};

  return apps;
}

inline std::vector<std::string_view> missing_names(const SonyApp &app, std::string_view text) {
  std::vector<std::string_view> out;

  for (const std::string_view name : app.names)
    if (text.find(name) == text.npos)
      out.push_back(name);

  return out;
}

// What look.js writes down as "ok" on 14.42 once everything was opened.
inline const std::vector<std::string_view> &menu_parts() {
  static const std::vector<std::string_view> parts = {
      "create", "jsx", "jsxs", "row style", "row size", "row place", "veil", "gap", "tabs", "tab names", "top bar", "top bar to play", "up to play", "play to tiles", "game page place", "small name", "menu place",
      "setBackground", "setSearchCondition", "getItems", "useSpaceFocus", "useKeepInHome", "useExperienceOptionsMenu", "fetchExperienceOptionsByTitleId", "findSelectedExperienceId", "OpenURL",
      "play button", "play button place", "card rows", "no edge", "side", "media page place", "createAdapter", "getTotalCount", "library menu", "settings light"};

  return parts;
}

inline std::vector<std::string_view> lines_of(std::string_view text) {
  std::vector<std::string_view> out;

  while (!text.empty()) {
    const size_t end = text.find('\n');

    out.push_back(text.substr(0, end));
    text = end == text.npos ? std::string_view() : text.substr(end + 1);
  }

  return out;
}

inline constexpr std::string_view kLook = "BetterPS5 look: ";

inline std::vector<std::string_view> parts_not_seen(std::string_view log) {
  std::set<std::string_view> seen;

  for (const std::string_view line : lines_of(log)) {
    const size_t at = line.find(kLook);

    if (at == line.npos)
      continue;

    // "row size ok, was 1 and 2"
    const std::string_view said = line.substr(at + kLook.size());
    const size_t ok = said.find(" ok");

    if (ok != said.npos && (ok + 3 == said.size() || said[ok + 3] == ','))
      seen.insert(said.substr(0, ok));
  }

  std::vector<std::string_view> out;

  for (const std::string_view part : menu_parts())
    if (!seen.count(part))
      out.push_back(part);

  return out;
}

// Nobody's games and addresses go into the report: app IDs (except Sony's own NPXS ones) and anything with three dots between numbers.
inline std::string without_details(std::string_view line) {
  const auto is = [&](size_t at, auto test) { return at < line.size() && test((unsigned char)line[at]); };
  const auto digit = [](unsigned char c) { return isdigit(c) != 0; };
  const auto upper = [](unsigned char c) { return isupper(c) != 0; };
  const auto word = [](unsigned char c) { return isalnum(c) != 0; };
  std::string out;

  for (size_t i = 0; i < line.size();) {
    const bool start = i == 0 || !word((unsigned char)line[i - 1]);
    size_t n = 0;

    while (n < 9 && (n < 4 ? is(i + n, upper) : is(i + n, digit)))
      ++n;

    if (start && n == 9 && !is(i + 9, digit) && line.substr(i, 4) != "NPXS") {
      out += "<app>";
      i += 9;
      continue;
    }

    size_t end = i, dots = 0;

    while (is(end, digit) || (end > i && line[end - 1] != '.' && is(end, [](unsigned char c) { return c == '.'; })))
      dots += line[end++] == '.';

    if (start && dots >= 3) {
      out += "<address>";
      i = end;
      continue;
    }

    out += line[i++];
  }

  return out;
}

// The lines of the menu's log that tell what went wrong. Only kinds of lines that are known not to name games or people.
inline std::vector<std::string> problems(std::string_view log) {
  std::vector<std::string> out;
  std::set<std::string> had;

  for (const std::string_view line : lines_of(log)) {
    const auto has = [&](std::string_view text) { return line.find(text) != line.npos; };
    const bool engine = (line.starts_with("[WARN]") || line.starts_with("[ERROR]") || line.starts_with("[FAIL]") || line.starts_with("[PASS]")) &&
                        (has(" [Mono] ") || has(" [HomeUI] ") || has(" [HOOK] ") || has(" [BetterPS5] ") || has(" [ShellUI] "));
    const bool look = has(kLook) && (has(" could not be ") || has("look: style failed") || has("look: module ") || has("look: listening failed") || has("look: store: TypeError") || has("look: store: ReferenceError"));
    const bool store = has("[Store] ") && (has(" is missing (") || has("The network did not start"));

    if (!engine && !look && !store)
      continue;

    const std::string clean = without_details(line.substr(0, 220));

    if (out.size() < 60 && had.insert(clean).second)
      out.push_back(clean);
  }

  return out;
}

inline constexpr std::string_view kRun = "== BetterPS5 test ", kDone = "== Finished";

// The last line of a test that never finished, so the console went down there. "" when there was none.
inline std::string unfinished(std::string_view report) {
  const size_t run = report.rfind(kRun), done = report.rfind(kDone);

  if (run == report.npos || (done != report.npos && done > run))
    return "";

  while (report.ends_with('\n'))
    report.remove_suffix(1);

  return std::string(report.substr(report.rfind('\n') + 1));
}

template <class List> std::string joined(const List &list) {
  std::string out;

  for (const auto &one : list)
    out.append(out.empty() ? "" : ", ").append(one);

  return out;
}
