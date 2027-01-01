// Takes Sony's home menu down on purpose, to prove that BetterPS5 comes back once and then switches
// itself off. For testing only, never part of a release.
// SPDX-License-Identifier: GPL-3.0-or-later

#include "log.h"
#include "process.h"
#include "system.h"
#include "system_includes.h"

#include "elfldr.h"

#include <signal.h>

int main() {
  elfldr_raise_privileges(getpid());

  if (is_app_running()) {
    notify("Crash test: close your game or app first.");
    return 1;
  }

  const pid_t menu = find_proc_by_name("SceShellUI");

  notify("Crash test: taking the home menu down now.");
  sleep(2);

  if (menu <= 0 || kill(menu, SIGKILL)) {
    notify("Crash test: could not reach the home menu.");
    return 1;
  }

  return 0;
}
