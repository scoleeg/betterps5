// Decides whether BetterPS5 may add itself to the home menu. No console calls, so guard_test.cpp runs on a PC.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once

#include <cstdint>
#include <cstdio>
#include <string>

// Where BetterPS5 starts (release.py reads these two for the update note). Below 8.00 Sony built the home menu another way
// and ours never shows up, above 14.42 there is no kstuff yet.
inline constexpr uint32_t kLowest = 0x0800, kHighest = 0x1442;

enum class Kstuff { None, Old, New };

// kstuff.elf and kstuff-14xx.elf don't check the firmware themselves, and the wrong one can crash the console.
// shortcut: two files until kstuff-ng 1.07 brings one for all.
inline Kstuff kstuff_for(uint32_t firmware) {
  return firmware < kLowest || firmware > kHighest ? Kstuff::None : firmware >= 0x1400 ? Kstuff::New : Kstuff::Old;
}

// Everywhere else people are told once that they use it at their own risk. Add a firmware when its testers are happy.
inline bool tested(uint32_t firmware) {
  return firmware == 0x1442;
}

// The menu process BetterPS5 last added itself to, and how often one of those went down.
struct MenuState {
  int crashes = 0;
  int pid = 0;
  int64_t born = 0;
};

enum class MenuStep { Watch, Add, Off };

inline constexpr int kMaxCrashes = 2;

// `same`: this is still the menu process in `state`. `rested`: the console slept since then,
// and the console itself may restart the menu after that.
inline MenuStep next_step(MenuState &state, bool same, bool rested) {
  if (state.crashes >= kMaxCrashes)
    return MenuStep::Off;

  if (same)
    return MenuStep::Watch;

  if (state.pid > 0 && !rested && ++state.crashes >= kMaxCrashes)
    return MenuStep::Off;

  return MenuStep::Add;
}

// kstuff counts as active after half a second, but goes on changing the system for about 20 more. Starting another
// program in that time can take the whole console down.
inline constexpr int kKstuffSeconds = 30;

// How many seconds to leave kstuff alone, from its age and how long the console has been on.
// An age that can't be right gets the whole wait.
inline int kstuff_needs(int64_t age, int64_t uptime) {
  return age < 0 || age > uptime ? kKstuffSeconds : age < kKstuffSeconds ? kKstuffSeconds - (int)age : 0;
}

inline std::string save_state(const MenuState &state) {
  return std::to_string(state.crashes) + " " + std::to_string(state.pid) + " " +
         std::to_string(state.born) + "\n";
}

// False when the text is damaged. An empty text is a fresh console start.
inline bool load_state(const std::string &text, MenuState &state) {
  long long born = 0;
  MenuState read;

  if (text.empty())
    return true;

  if (sscanf(text.c_str(), "%d %d %lld", &read.crashes, &read.pid, &born) != 3 ||
      read.crashes < 0)
    return false;

  read.born = born;
  state = read;

  return true;
}
