// Small functions of BetterPS5 itself: awake while something installs, the right time, a cooler PS5,
// and the switches of the counter in games.
// One round every 30 seconds. No PS5 parts in here, so it is tested on the PC.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include "installer.h"

#include <cstdlib>

#include <unistd.h>

// A time server's answer (NTP, 48 bytes) as seconds since 1970, 0 when it can't be used.
inline int64_t server_time(const uint8_t *answer, size_t size) {
  if (size < 48 || (answer[0] & 7) != 4 || !answer[1] || answer[1] > 15 || answer[0] >> 6 == 3)
    return 0;

  // Its count starts in 1900 and starts over in 2036. Left like this, it is right until 2106.
  const uint32_t seconds = (uint32_t(answer[40]) << 24 | uint32_t(answer[41]) << 16 | uint32_t(answer[42]) << 8 | answer[43]) - 2208988800u;
  return seconds > 1798000000u ? seconds : 0; // before this was written: nonsense
}

class Care {
public:
  static constexpr int COOL = 65;  // °C the fan aims for. Sony's own is 77 to 91, depending on the PS5

  std::function<bool()> busy;                // something is being installed
  std::function<void()> stay_awake;
  std::function<int64_t()> internet_time, now; // 0: no answer
  std::function<bool(int64_t)> set_time;
  std::function<int()> fan;                  // the temperature it aims for, 0 when it can't be read
  std::function<bool(int)> set_fan;
  std::function<void(const std::string &)> log;

  // counter: a file that is there while the menu should show the frame rate, with the names of what else to show. The menu reads it itself.
  Care(const std::string &file, const std::string &counter) : path(file), counter(counter) {
    const nlohmann::json saved = nlohmann::json::parse(read_file(path, 4096), nullptr, false);

    if (saved.is_object() && saved.contains("cool") && saved["cool"].is_boolean())
      cool = saved["cool"].get<bool>();
    for (auto &[name, on] : more)
      if (saved.is_object() && saved.contains(name) && saved[name].is_boolean())
        on = saved[name].get<bool>();
    if (saved.is_object() && saved.contains("fan") && saved["fan"].is_number_integer() && saved["fan"] > COOL && saved["fan"] <= 95)
      own = saved["fan"].get<int>();
  }

  void round() {
    if (busy())
      stay_awake();

    {
      std::lock_guard<std::mutex> guard(lock);

      // A PS5 restart gives the fan back to Sony, and so do some games.
      if (cool)
        cool_down();
      if (wait-- > 0)
        return;
    }

    // Not under the lock: the menu must not wait for the internet.
    const int64_t right = internet_time();
    std::lock_guard<std::mutex> guard(lock);

    wait = right ? 120 : 10; // an hour, or five minutes

    // Only forward. Back, even two seconds at a time, stops Sony's SceJSCd: "System Software Error" (14.42).
    if (!right || right - now() <= 60)
      return;

    const std::string off = std::to_string(right - now());
    log("The clock was " + off + " seconds behind, " + (set_time(right) ? "set" : "couldn't set it"));
  }

  // what: "cool", "fps", or what else the counter shows. False when there is no such thing.
  bool turn(const std::string &what, bool on) {
    std::lock_guard<std::mutex> guard(lock);

    if (what == "cool") {
      if (on)
        cool = cool_down();
      else {
        // Someone else's choice stays.
        if (cool && own && fan() == COOL)
          set_fan(own);

        cool = false;
      }
    } else if (what == "fps")
      show(on);
    else if (more.count(what)) {
      more[what] = on;

      if (shown())
        show(true);
    } else
      return false;

    save();
    return true;
  }

  std::string status() {
    std::lock_guard<std::mutex> guard(lock);
    nlohmann::json now = more;

    now["cool"] = cool;
    now["fps"] = shown();
    return now.dump();
  }

private:
  const std::string path, counter;
  std::mutex lock;
  bool cool = false;
  std::map<std::string, bool> more{{"low", false}, {"heat", false}, {"memory", false}, {"speed", false}}; // in the counter: lowest rate, temperature, memory, fan
  int own = 0, wait = 0; // own: what the fan aimed for before us

  bool shown() const { return !access(counter.c_str(), F_OK); }

  void show(bool on) const {
    std::string names;

    for (const auto &[name, wanted] : more)
      if (wanted)
        names += name + " ";

    on ? (void)write_file(counter, names) : (void)remove(counter.c_str());
  }

  // False when the fan doesn't listen. A target that is lower already is somebody's choice.
  bool cool_down() {
    const int target = fan();

    if (target <= COOL)
      return target > 0;

    if (own != target) {
      own = target;
      save();
    }

    const bool done = set_fan(COOL);

    if (done != listens)
      log(done ? "The fan aims for 65 degrees" : "The fan doesn't listen");

    listens = done;
    return done;
  }

  bool listens = false;

  void save() const {
    nlohmann::json all = more;

    all["cool"] = cool;
    all["fan"] = own;
    write_file(path, all.dump());
  }
};
