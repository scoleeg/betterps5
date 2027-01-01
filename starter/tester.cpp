// The test for people on other firmwares: looks whether everything BetterPS5 needs is there, then tries it once.
// It is the real starter with another main(), so what passes here is what gets released. See docs/testing.md.
// SPDX-License-Identifier: GPL-3.0-or-later

#define TESTER
#include "main.cpp"
#include "report.h"

#include <fcntl.h>
#include <sys/ioctl.h>

static constexpr const char *kReport = HEN_DIRECTORY "test-report.txt";
static constexpr const char *kOnUsb = "/BetterPS5-test-report.txt";
static constexpr int kTrySeconds = 300;

// Onto the disk at once: after a crash of the console, the last line tells where it happened.
static void note(const std::string &line) {
  FILE *file = fopen(kReport, "a");

  if (file) {
    fprintf(file, "%s\n", line.c_str());
    fflush(file);
    fsync(fileno(file));
    fclose(file);
  }

  hen_log(INFO, "[Test] %s", line.c_str());
}

static bool report_to_usb() {
  const std::string text = read_text_file(kReport);
  bool saved = false;

  for (int i = 0; i < 8; ++i) {
    const std::string drive = "/mnt/usb" + std::to_string(i);
    struct statfs mounted {};

    if (!statfs(drive.c_str(), &mounted) && drive == mounted.f_mntonname && !(mounted.f_flags & MNT_RDONLY))
      saved = write_asset((drive + kOnUsb).c_str(), (const uint8_t *)text.data(), text.size()) || saved;
  }

  return saved;
}

static int finish(const std::string &result, const std::string &say, bool tried = false) {
  note("Result: " + result);
  note(std::string(kDone) + (tried ? "\n\nPlease answer before you send this:\n"
                                     "- Did the tabs, the pictures and the texts look right?\n"
                                     "- Did the Store open, and did its pictures load?\n"
                                     "- Did anything freeze, flicker or look wrong? A photo helps.\n"
                                   : "\n"));

  const bool saved = report_to_usb();

  // Two messages: the PS5 cuts a message off after four lines.
  notify("Test: %s", say.c_str());
  sleep(8);
  notify(saved ? "The test report is on your USB drive." : "No USB drive found.\nConnect one and load the test again to get the report.");
  return 0;
}

// One of Sony's menu files, readable. The same way nexHEN reads Settings; the file itself doesn't change.
static std::string sony_file(const std::string &path) {
  std::vector<uint8_t> file;
  const int device = open("/dev/rnps", O_RDWR);
  int result = -1;

  if (device < 0)
    note(std::string("  /dev/rnps: ") + strerror(errno));

  if (device >= 0 && path_exists(path.c_str()) && read_payload(path.c_str(), file)) {
    rnps_decrypt_args args = {file.data(), (int)file.size(), (int)0x800F1225};

    result = ioctl(device, _IOWR('R', 3, rnps_decrypt_args), &args);

    const int refused = result ? errno : 0;

    if (!result)
      result = args.error;

    if (result)
      note("  " + path + ": " + (refused ? strerror(refused) : sce_error(result)));
  }

  if (device >= 0)
    close(device);

  return result ? "" : std::string(file.begin(), file.end());
}

// True when Sony's menu has every name we need. Changes nothing.
static bool menu_fits() {
  const auto app_file = [](const std::string &id, const char *name) {
    const std::string text = sony_file("/system_ex/rnps/apps/" + id + "/" + name);

    return text.empty() ? sony_file("/mnt/rnps/apps/" + id + "/" + name) : text;
  };
  const std::string shared = app_file("NPXS40141", "base_dll.ps.bundle.hbc"); // what Sony's apps have in common
  bool fits = true;

  note("Shared menu file: " + std::string(shared.empty() ? "not found" : "read"));

  for (const SonyApp &app : sony_apps()) {
    const std::string text = app_file(app.id, "application.ps.bundle");
    const auto missing = missing_names(app, text + "\n" + shared);

    note(std::string("Sony's ") + app.what + ": " + (text.empty() ? "could not be read" : missing.empty() ? "all " + std::to_string(app.names.size()) + " names found" : "missing " + joined(missing)));

    if (old_kind(text))
      note("  It is built the old way");

    fits = fits && !text.empty() && missing.empty();
  }

  return fits;
}

static std::string log_since(const char *name, size_t start) {
  const std::string text = read_text_file(std::string(HEN_DIRECTORY "logs/") + name);

  return text.size() < start ? text : text.substr(start); // it starts again when it gets too long
}

static int try_menu() {
  bool rested = false;
  const process_info menu = settled_menu(rested);
  const size_t menu_log = log_since("shellui.txt", 0).size();
  size_t not_seen = 0;
  int seconds = 0;

  rested = false;
  note("Starting the menu. If this is the last line, the console went down here");

  // So that BetterPS5, loaded after the test, knows this menu already has it.
  if (!store_state({0, menu.process_id, menu.born_microseconds}))
    return finish("no room for a note in the temporary folder", "it could not write to the temporary folder.\nRestart the console.");

  launch_by_uri("pshomeui:navigateToHome?bootCondition=psButton");
  add_to_menu(menu);

  const bool ready = path_exists(SHELLUI_READY_MARKER);

  note(std::string("The menu part is ") + (ready ? "ready" : "not ready"));

  static constexpr const char *tasks[] = {
      "1 of 4: press L1 and R1 to go through all tabs.\nStop on a game for a moment.",
      "2 of 4: open Game Library at the end of the row.\nPress the Options button on a game, then go back.",
      "3 of 4: open the Store (the cart, top right).\nOpen an app's page, then go back.",
      "4 of 4: open Settings (the gear, top right), then PS5 Settings.\nThen go back to the home screen."};

  // Once only: when the menu goes down, Sony's own comes back and stays.
  for (; ready && seconds < kTrySeconds && same_instance(menu_process(), menu); ++seconds) {
    if (seconds % 60 == 5 && seconds / 60 < 4)
      notify("Test, %s", tasks[seconds / 60]);

    resting(rested);
    sleep(1);
  }

  const bool alive = same_instance(menu_process(), menu);
  const std::string log = log_since("shellui.txt", menu_log);
  const auto missing = parts_not_seen(log);

  not_seen = missing.size();
  note("Parts of the menu that worked: " + std::to_string(menu_parts().size() - not_seen) + " of " + std::to_string(menu_parts().size()));

  if (not_seen)
    note("Not seen, maybe because it wasn't opened: " + joined(missing));

  for (const std::string &line : problems(log))
    note("  " + line);

  if (rested)
    note("The console was in rest mode during the test");

  if (!alive)
    return finish("the menu went down after " + std::to_string(seconds) + " seconds", "the menu went down.\nYou have Sony's menu again. Restart the console.", true);

  if (!ready)
    return finish("the menu did not accept it", "the menu did not accept it.\nRestart the console.", true);

  return finish("the menu ran for " + std::to_string(seconds) + " seconds", "done, thank you!\nA restart brings back the normal menu.", true);
}

static int run() {
  prepare();

  if ((g_lock = lock_file(SYS_TMP "starter.lock")) < 0) {
    notify("BetterPS5 is already running.\nRestart the console, then load only the test.");
    return 0;
  }

  // The test before this one took the console down. First the report, and only the next time another try.
  const std::string last = unfinished(read_text_file(kReport));

  if (!last.empty())
    return finish("the test before this one stopped at: " + last, "the last test didn't finish.\nPlease send its report before you try again.");

  const uint32_t firmware = kernel_get_fw_version() >> 16;
  char model[1024]{};

  sceKernelGetHwModelName(model);
  note(std::string(kRun) + VERSION);
  note("Firmware " + firmware_text() + ", model " + std::string(model, strnlen(model, 40)) + ", on for " + std::to_string(uptime_ms() / 1000) + " seconds");

  if (only_look(firmware)) {
    notify("Test on %s.\nIt only looks. Nothing is changed.", firmware_text().c_str());

    const bool fits = menu_fits();

    return finish(std::string("only looked, ") + (fits ? "every name is there" : "the menu is different here"), "done, thank you!\nIt only looked, nothing was changed.");
  }

  if (!pick_kstuff())
    return finish("this firmware is not in the test yet", "this firmware is not in the test yet.\nNothing was changed.");

  const std::string other = other_menu_tool();

  note("Already there: kstuff " + std::string(kstuff_active() ? "yes" : "no") + ", a mounter " + (mounter_running() ? "yes" : "no") + ", ELF loader " + (port_open(ELFLDR_PORT) ? "yes" : "no") +
       ", other menu tool " + (other.empty() ? "no" : other));

  if (!other.empty())
    return finish("another menu tool is running", "another menu tool is running.\nRestart the console and load only the test.");

  // Twice in the same menu could crash it.
  if (path_exists(SHELLUI_READY_MARKER))
    return finish("BetterPS5 was already in the menu", "BetterPS5 is already in the menu.\nRestart the console, then load only the test.");

  if (is_app_running())
    return finish("a game or app was open", "close your game or app first.\nThen load the test again.");

  notify("Test on %s, about 7 minutes.\nUse it at your own risk.\nIf something goes wrong, restart your PS5.", firmware_text().c_str());

  // What is missing doesn't stop BetterPS5 either: those parts stay Sony's.
  if (!menu_fits())
    note("The menu is different here. Trying it anyway");

  note(std::string("Starting kstuff, the one for ") + (kstuff_for(firmware) == Kstuff::Old ? "13.60 and below" : "14.00 and up"));

  if (!kstuff_done())
    return finish("kstuff did not start", "kstuff did not start.\nRestart the console.");

  note("Starting the mounter");
  note(std::string("The mounter is ") + (start_mounter() ? "running" : "not running"));
  note("Starting the store helper");

  const size_t store_log = log_since("store.txt", 0).size();

  keep_store();
  note(std::string("The store helper ") + (wait_for(20000, 500, [] { return port_open(10150); }) ? "answers" : "does not answer"));

  for (const std::string &line : problems(log_since("store.txt", store_log)))
    note("  " + line);

  write_pictures();
  return try_menu();
}
