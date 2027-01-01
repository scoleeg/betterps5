// BetterPS5 starter: brings up kstuff-ng, ShadowMountPlus and the BetterPS5 part of the home menu, then
// keeps watching the menu. It never closes a game and never stops another program.
// Built on nexHEN, Copyright (C) 2026 ItsJokerZz, GPL version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later

#include "globals.h"
#include "log.h"
#include "payload.h"
#include "process.h"
#include "shellui.h"
#include "system.h"
#include "system_includes.h"

#include "elfldr.h"
#include "guard.h"
#include "key.h"
#include "nineS.hpp"
#include "update.h"
#include "xz_unpack.h"

#include <signal.h>
#include <sys/mount.h>

#define EMBEDDED(name)                                                         \
  extern "C" uint8_t _binary_##name##_start[], _binary_##name##_end[]

EMBEDDED(kstuff_xz);
EMBEDDED(kstuff13_xz);
EMBEDDED(shadowmount_xz);
EMBEDDED(store_xz);
EMBEDDED(shellui_elf);
EMBEDDED(icon_png);
EMBEDDED(logo_png);
EMBEDDED(shade_png);
EMBEDDED(light_cyan_png);
EMBEDDED(light_blue_png);
EMBEDDED(light_purple_png);
EMBEDDED(light_pink_png);
EMBEDDED(light_red_png);
EMBEDDED(light_orange_png);
EMBEDDED(light_green_png);
EMBEDDED(light_gray_png);
EMBEDDED(beam_png);

static struct {
  const uint8_t *start, *end;
  size_t size;
} g_kstuff = {_binary_kstuff_xz_start, _binary_kstuff_xz_end, KSTUFF_SIZE};
static constexpr int kSettleSeconds = 10;
static constexpr int kReadySeconds = 60;
static constexpr int kStableSeconds = 180;
static constexpr int kSuspendGapSeconds = 20;
static constexpr const char *kState = SYS_TMP "menu.txt";
static constexpr const char *kWarned = HEN_DIRECTORY "untested.txt";
static constexpr const char *kUpdates = HEN_DIRECTORY "update";

static bool save_logs() {
  // Only onto a drive that asks for it with a BetterPS5-logs folder.
  for (int index = 0; index < 8; ++index) {
    const std::string drive = "/mnt/usb" + std::to_string(index);
    const std::string folder = drive + "/BetterPS5-logs/";
    struct statfs mounted {};

    if (statfs(drive.c_str(), &mounted) || drive != mounted.f_mntonname ||
        !path_exists(folder.c_str()))
      continue;

    bool saved = true;

    for (const char *log : {"starter.txt", "shellui.txt"}) {
      const std::string text =
          read_text_file(std::string(HEN_DIRECTORY "logs/") + log);

      saved = write_asset((folder + log).c_str(), (const uint8_t *)text.data(),
                          text.size()) &&
              saved;
    }

    return saved;
  }

  return false;
}

static int stop(const std::string &why) {
  hen_log(ERROR, "[Starter] %s", why.c_str());
  notify("BetterPS5 stopped.\n%s%s", why.c_str(),
         save_logs() ? "\nLogs saved to USB." : "");

  return 1;
}

static std::string running(std::initializer_list<const char *> names) {
  for (const process_info &p : proc_list()) {
    const std::string name = lower_text(p.name + " " + p.thread_name);

    for (const char *wanted : names)
      if (p.process_id != getpid() && name.find(wanted) != std::string::npos)
        return p.name;
  }

  return "";
}

static std::string other_menu_tool() {
  if (path_exists(SYSTEM_TMP "nexHEN/shellui_ready"))
    return "nexHEN";

  // ZhiThemes and onionHEN share this folder; a restart empties it.
  if (path_exists(SYSTEM_TMP "onionhen"))
    return "ZhiThemes or onionHEN";

  return running({"etahen", "onion_", "nexhen", "zhithemes"});
}

static bool start_elf(const char *name, uint8_t *elf, size_t size) {
  const bool sent = port_open(ELFLDR_PORT) && relay_elf(elf, size);
  const bool started = sent || spawn_payload(name, elf, size) > 0;

  hen_log(started ? INFO : ERROR, "[Starter] %s %s", name,
          sent      ? "went to the ELF loader"
          : started ? "was started directly"
                    : "could not be started");

  return started;
}

static bool start_payload(const char *name, const uint8_t *packed,
                          const uint8_t *end, size_t size) {
  std::vector<uint8_t> elf(size);
  // Before the risky part, so that the log names it if the console goes down.
  hen_log(INFO, "[Starter] Starting %s, %d s after the console", name, (int)(uptime_ms() / 1000));

  const int result = unpack(packed, end - packed, elf.data(), elf.size());

  if (result) {
    hen_log(ERROR, "[Starter] Could not unpack %s (%d)", name, result);
    return false;
  }

  return start_elf(name, elf.data(), elf.size());
}

static bool kstuff_active() {
  uint8_t probe[0x10]{};

  return sceKernelMprotect(probe, sizeof(probe), 0x7) >= 0;
}

static bool start_kstuff() {
  if (kstuff_active()) {
    hen_log(INFO, "[Starter] kstuff is already active");
    return true;
  }

  // Someone else may be loading it right now. Two at once could crash the console.
  if (running({"kstuff"}).empty() &&
      !start_payload("kstuff.elf", g_kstuff.start, g_kstuff.end, g_kstuff.size))
    return false;

  hen_log(INFO, "[Starter] Waiting for kstuff");

  int waited = 0;
  const bool active = wait_for(60000, 500, kstuff_active, &waited);

  hen_log(active ? PASS : ERROR, "[Starter] kstuff %s after %d ms",
          active ? "is active" : "is not active", waited);

  return active;
}

// Starts kstuff if needed, and leaves it alone until it is done, also when something else started it just before us.
static bool kstuff_done() {
  if (!start_kstuff())
    return false;

  const int64_t now = uptime_ms() / 1000;
  int64_t age = -1;

  for (const process_info &p : proc_list())
    if (p.process_id != getpid() && lower_text(p.name + " " + p.thread_name).find("kstuff") != std::string::npos)
      age = now - p.born_microseconds / 1000000; // both count from when the console was switched on

  const int seconds = kstuff_needs(age, now);

  hen_log(INFO, "[Starter] kstuff is %lld s old, waiting %d s", (long long)age, seconds);

  for (int i = 0; i < seconds; ++i)
    sleep(1);

  return true;
}

static bool mounter_running() {
  return !running({"shadowmountplus", "kraken-mount"}).empty();
}

static bool start_mounter() {
  if (mounter_running()) {
    hen_log(INFO, "[Starter] A mounter is already running");
    return true;
  }

  static constexpr char config[] =
      "# Written by BetterPS5, because there was no ShadowMountPlus configuration.\n"
      "[config]\nversion = 2\n\n"
      "[general]\n"
      "# Hides messages like \"Installing\", which the store shows itself. Errors still show.\n"
      "quiet_mode = on\n\n"
      "[api]\n"
      "# Its web page has no password. Use 0.0.0.0 to open it to your network.\n"
      "bind_address = 127.0.0.1\n";
  const std::string folder = DATA_DIR "shadowmount/";

  // Existing settings stay as they are, also the ones from older versions.
  if (!path_exists((folder + "config.ini").c_str()) &&
      !path_exists((folder + "autotune.ini").c_str()) &&
      !path_exists((folder + "smb.json").c_str())) {
    mkdir(folder.c_str(), 0777);

    if (!write_asset((folder + "config.ini").c_str(), (const uint8_t *)config,
                     sizeof(config) - 1)) {
      hen_log(ERROR, "[Starter] ShadowMountPlus stays off: its settings "
                     "could not be written");
      return false;
    }
  }

  const bool started =
      start_payload("shadowmountplus.elf", _binary_shadowmount_xz_start,
                    _binary_shadowmount_xz_end, SHADOWMOUNT_SIZE) &&
      wait_for(15000, 500, mounter_running);

  hen_log(started ? PASS : ERROR, "[Starter] ShadowMountPlus %s",
          started ? "is running" : "did not start");

  return started;
}

// The store's helper is its own program, started last. When it is gone, by a mistake or because someone asked, it comes back.
static void keep_store() {
  static int64_t last = -60000;

  if (uptime_ms() - last < 30000 || !running({"betterps5 store"}).empty())
    return;

  last = uptime_ms();

  // Without it only the store page doesn't work, and that page says so.
  start_payload("store.elf", _binary_store_xz_start, _binary_store_xz_end,
                STORE_SIZE);
}

static int g_lock = -1;

static std::string firmware_text() {
  const uint32_t firmware = kernel_get_fw_version() >> 16;
  char text[8];

  snprintf(text, sizeof(text), "%x.%02x", firmware >> 8, firmware & 0xff);
  return text;
}

// Starts the newest version that was downloaded, if it is newer than this one. True: it runs, and this one has to end.
// `before` runs when there is one, just before it starts.
static bool hand_over(const std::function<bool()> &before = nullptr) {
  const Choice next = choose(kUpdates, VERSION, LIST_KEY, firmware_text());

  if (!next.failed.empty()) {
    hen_log(ERROR, "[Starter] Version %s didn't get through its last start", next.failed.c_str());
    notify("BetterPS5 %s didn't start properly.\nYou have version %s again.", next.failed.c_str(),
           next.folder.empty() ? VERSION : next.release.version.c_str());
  }

  if (next.folder.empty() || (before && !before()) || !begins(next.folder))
    return false;

  std::string elf = read_file(next.folder + "/betterps5.elf", UPDATE_MAX);

  hen_log(INFO, "[Starter] Version %s goes on from here", next.release.version.c_str());
  close(g_lock); // the next one needs it

  const bool runs = start_elf("the new version", (uint8_t *)elf.data(), elf.size()) &&
                    wait_for(20000, 500, [] { return !running({"betterps5 starter"}).empty(); });

  if (!runs) {
    hen_log(ERROR, "[Starter] It didn't start, so this one stays");
    g_lock = lock_file(SYS_TMP "starter.lock");
  }

  return runs;
}

static process_info menu_process() {
  const pid_t pid = find_proc_by_name("SceShellUI");

  if (pid > 0)
    for (const process_info &p : proc_list())
      if (p.process_id == pid)
        return p;

  return {};
}

// True while the console rests. `rested` stays set until the caller clears it.
static bool resting(bool &rested) {
  static int64_t last_offset = INT64_MAX;
  const int state = sceSystemStateMgrGetCurrentState();
  const bool now = state == 300 || state == 500;
  const int64_t offset = time(nullptr) - uptime_ms() / 1000;

  // The uptime stands still while the console sleeps.
  if (now || (last_offset != INT64_MAX &&
              offset - last_offset > kSuspendGapSeconds)) {
    if (!rested)
      hen_log(INFO, "[Starter] Rest mode");
    rested = true;
  }

  last_offset = offset;

  return now;
}

static process_info settled_menu(bool &rested) {
  const uint64_t unsafe =
      P_PPWAIT | P_WEXIT | P_WKILLED | P_INEXEC | P_TRACED | P_STOPPED;
  process_info last;
  int seconds = 0;

  while (seconds < kSettleSeconds) {
    const process_info menu = menu_process();
    const bool fine = !resting(rested) && menu.process_id > 0 &&
                      !(menu.flags & unsafe) &&
                      (menu.state == SRUN || menu.state == SSLEEP);

    seconds = fine && same_instance(menu, last) ? seconds + 1 : 0;
    last = menu;
    sleep(1);
  }

  return last;
}

static bool store_state(const MenuState &state) {
  const std::string text = save_state(state);

  return write_asset(kState, (const uint8_t *)text.data(), text.size());
}

static void add_to_menu(const process_info &menu) {
  ElfImage image;

  hen_log(INFO, "[Starter] Going into the menu (pid %d)", (int)menu.process_id);

  // Rest mode can take the raised privileges away.
  elfldr_raise_privileges(getpid());
  remove(SHELLUI_READY_MARKER);

  const bool added = inject_elf(
      menu.process_id, _binary_shellui_elf_start,
      _binary_shellui_elf_end - _binary_shellui_elf_start, true, &image);

  hen_log(INFO, "[Starter] Adding BetterPS5 to the menu (pid %d): %s",
          (int)menu.process_id, added ? "ok" : "failed");

  // nexHEN has seen the menu part start even after a reported failure, so the marker decides.
  wait_for(kReadySeconds * 1000, 500, [&] {
    return path_exists(SHELLUI_READY_MARKER) ||
           !same_instance(menu_process(), menu);
  });
}

static int keep_menu() {
  MenuState state;
  bool rested = false, greeted = false, stable = false;

  if (!load_state(read_text_file(kState), state))
    return stop("Its temporary data is damaged. Restart the console.");

  for (;;) {
    const process_info menu = settled_menu(rested);
    process_info known;

    known.process_id = state.pid;
    known.born_microseconds = state.born;

    const int crashes = state.crashes;
    const MenuStep step = next_step(state, same_instance(known, menu), rested);

    hen_log(INFO, "[Starter] Menu pid %d: %s, %d crash(es)",
            (int)menu.process_id,
            step == MenuStep::Watch ? "already has BetterPS5"
            : step == MenuStep::Add ? "needs BetterPS5"
                                    : "stays Sony's own",
            state.crashes);

    if (step == MenuStep::Off) {
      store_state(state);
      return stop("The home menu went down twice, so it stays Sony's own "
                  "until you restart the console. Your games still work.");
    }

    if (step == MenuStep::Add) {
      state.pid = menu.process_id;
      state.born = menu.born_microseconds;

      // Without this note a crash would not be counted.
      if (!store_state(state))
        return stop("It could not write to the console's temporary folder.");

      if (!greeted)
        launch_by_uri("pshomeui:navigateToHome?bootCondition=psButton");

      add_to_menu(menu);

      if (!same_instance(menu_process(), menu))
        continue;
    }

    if (!path_exists(SHELLUI_READY_MARKER))
      return stop("The home menu did not accept it. Restart the console "
                  "before you try again.");

    if (!greeted)
      notify("BetterPS5 is ready.\nIf you don't see it on the home screen, close "
             "any open game or app.");
    else if (state.crashes > crashes)
      notify("The menu crashed. BetterPS5 is back.\nOne more crash turns it off.");

    greeted = true;
    rested = false;

    for (int seconds = 0; same_instance(menu_process(), menu); ++seconds) {
      const bool sleeping = resting(rested);

      sleep(1);

      if (seconds % 3 == 2 && !sleeping)
        keep_store();

      // Asked for in our Settings, so it doesn't count as a crash.
      if (!sleeping && !remove(RESTART_FILE)) {
        const bool closed = !is_app_running() && !kill(menu.process_id, SIGKILL);

        rested = rested || closed;
        hen_log(INFO, "[Starter] Asked to restart the menu: %s", closed ? "ok" : "not now");
      }

      // The same, and then the new version adds itself to the fresh menu. kstuff and the mounter go on.
      if (!sleeping && !remove(LOAD_FILE) && !is_app_running() && hand_over([&] {
            if (kill(menu.process_id, SIGKILL))
              return false;

            rested = true;
            state.pid = 0;
            state.born = 0;
            store_state(state);

            for (const process_info &p : proc_list())
              if (lower_text(p.name + " " + p.thread_name).find("betterps5 store") != std::string::npos)
                kill(p.process_id, SIGKILL);

            return true;
          }))
        return 0;

      if (seconds == kStableSeconds && !stable) {
        stable = true;
        runs_well(kUpdates, VERSION);
        hen_log(PASS, "[Starter] The menu ran for %d seconds with BetterPS5",
                kStableSeconds);

        if (save_logs())
          notify("BetterPS5: logs saved to USB.");
      }
    }

    hen_log(WARN, "[Starter] The menu (pid %d) is gone%s", (int)menu.process_id,
            rested ? " after rest mode, or because someone asked" : "");
  }
}

static void write_pictures() {
  if (!write_asset(HOMEUI_NAV_ICON, _binary_icon_png_start,
                   _binary_icon_png_end - _binary_icon_png_start))
    hen_log(WARN, "[Starter] Could not write the button's icon");

  // Lies between the store's big pictures and the text on them.
  if (!write_asset(ASSETS_DIR "shade.png", _binary_shade_png_start,
                   _binary_shade_png_end - _binary_shade_png_start))
    hen_log(WARN, "[Starter] Could not write the store's shade");

  // The menu's background in each colour, and the light that moves over it.
#define LIGHT(name) {ASSETS_DIR "light-" #name ".png", _binary_light_##name##_png_start, _binary_light_##name##_png_end}
  const struct {
    const char *path;
    const uint8_t *start, *end;
  } lights[] = {LIGHT(cyan), LIGHT(blue), LIGHT(purple), LIGHT(pink), LIGHT(red), LIGHT(orange), LIGHT(green), LIGHT(gray),
                {ASSETS_DIR "beam.png", _binary_beam_png_start, _binary_beam_png_end}};
#undef LIGHT

  for (const auto &one : lights)
    if (!write_asset(one.path, one.start, one.end - one.start))
      hen_log(WARN, "[Starter] Could not write %s", one.path);
}

static void prepare() {
  signal(SIGPIPE, SIG_IGN);
  elfldr_raise_privileges(getpid());
  sceKernelSetProcessName(NAME " Starter");
  mkdir(HEN_DIRECTORY, 0777);
  mkdir(ASSETS_DIR, 0777);
  hen_tmp_prepare();
  set_logger([](const char *line) { hen_log(INFO, "%s", line); });

  // Next to our messages, so before the first one.
  if (!write_asset(ASSETS_DIR "logo.png", _binary_logo_png_start, _binary_logo_png_end - _binary_logo_png_start))
    hen_log(WARN, "[Starter] Could not write the logo");
}

// The kstuff for this firmware. False: there is none.
static bool pick_kstuff() {
  const Kstuff kstuff = kstuff_for(kernel_get_fw_version() >> 16);

  if (kstuff == Kstuff::Old)
    g_kstuff = {_binary_kstuff13_xz_start, _binary_kstuff13_xz_end, KSTUFF13_SIZE};

  return kstuff != Kstuff::None;
}

// Once for each firmware.
static void warn_untested() {
  const std::string firmware = firmware_text();

  if (tested(kernel_get_fw_version() >> 16) || read_text_file(kWarned) == firmware)
    return;

  notify("BetterPS5 is untested on %s.\nUse it at your own risk.\nIf something goes wrong, restart your PS5.", firmware.c_str());
  write_asset(kWarned, (const uint8_t *)firmware.data(), firmware.size());
}

static int run();

// Returning from here unloads Sony's notification library while its thread still runs. That crashes, and the PS5
// then keeps us frozen with our lock, so nothing of ours starts again until a restart.
int main() {
  _exit(run());
}

#ifndef TESTER // tester.cpp has its own
static int run() {
  prepare();

  hen_log(INFO, "[Starter] BetterPS5 " VERSION " on firmware %s", firmware_text().c_str());

  if (!pick_kstuff())
    return stop("It doesn't support system software " + firmware_text() + " yet.");

  if ((g_lock = lock_file(SYS_TMP "starter.lock")) < 0) {
    notify("BetterPS5 is already running.");
    return 0;
  }

  remove(LOAD_FILE);
  warn_untested();

  static constexpr const char *starting = "BetterPS5 is starting.\nThis can take a minute.";
  static constexpr const char *no_kstuff = "kstuff did not start. Restart the console and try again.";
  const bool early = kstuff_active() || !running({"kstuff"}).empty();

  // A newer version is another program too, so it waits for a kstuff that is already there. Otherwise it brings its own.
  if (early) {
    notify(starting);

    if (!kstuff_done())
      return stop(no_kstuff);
  }

  if (hand_over())
    return 0;

  const std::string other = other_menu_tool();

  if (!other.empty())
    return stop(other + " is already in the home menu. Restart the console and "
                        "load only BetterPS5.");

  if (!early) {
    notify(starting);

    if (!kstuff_done())
      return stop(no_kstuff);
  }

  if (!start_mounter())
    notify("ShadowMountPlus did not start.\nGames on your drives may be "
           "missing.");

  write_pictures();

  return keep_menu();
}
#endif
