// g++ -std=c++20 report_test.cpp -o report_test && ./report_test ../menu/look.js
#undef NDEBUG
#include "report.h"

#include <cassert>
#include <cstdio>
#include <fstream>
#include <iterator>

int main(int, char **args) {
  // Never both: where it only looks, nothing may be started.
  for (uint32_t firmware = 0; firmware < 0x2000; ++firmware)
    assert(!only_look(firmware) || kstuff_for(firmware) == Kstuff::None);
  assert(only_look(0x0403) && only_look(0x0761) && !only_look(0x0800) && !only_look(0x0402) && !only_look(0x1442) && !only_look(0));
  assert(old_kind("a __haul_application b") && !old_kind("") && !old_kind("haul"));

  // Both lists have to go along with the menu script.
  std::ifstream file(args[1]);
  const std::string look{std::istreambuf_iterator<char>(file), {}};
  assert(look.size() > 100000);
  for (const SonyApp &app : sony_apps())
    for (const std::string_view name : app.names)
      if (look.find(name) == look.npos)
        printf("%s: look.js doesn't use %s\n", app.what, std::string(name).c_str()), assert(false);
  for (const std::string_view part : menu_parts()) {
    const std::string name(part);
    if (look.find("ok(\"" + name + "\"") == look.npos && look.find(", \"" + name + "\", function") == look.npos && look.find("log(\"" + name + " ok\")") == look.npos && name != "jsx" && name != "jsxs")
      printf("look.js never says %s\n", name.c_str()), assert(false);
  }

  const SonyApp app{"X", "x", {"one", "two"}};
  assert(missing_names(app, "...twoone").empty() && joined(missing_names(app, "xtwox")) == "one" && joined(missing_names(app, "")) == "one, two");

  std::string all;
  for (const std::string_view part : menu_parts())
    all += "[INFO] [RNPS] [nexHEN] BetterPS5 look: " + std::string(part) + " ok\n";
  assert(parts_not_seen(all).empty() && parts_not_seen("").size() == menu_parts().size());
  const std::string some = "x BetterPS5 look: row size ok, was 1 and 2\nx BetterPS5 look: tabs could not be replaced\nx BetterPS5 look: gap okay\n";
  const std::string left = ", " + joined(parts_not_seen(some)) + ",";
  assert(left.find(", row size,") == left.npos && left.find(", tabs,") != left.npos && left.find(", gap,") != left.npos);

  assert(without_details("PPSA12544 in /mnt/NPXS40002/CUSA00900 v1.2") == "<app> in /mnt/NPXS40002/<app> v1.2");
  assert(without_details("from 192.168.1.20:80, 14.42, 1.2.3, 0x1442") == "from <address>:80, 14.42, 1.2.3, 0x1442");
  assert(without_details("") == "" && without_details("PPSA1254") == "PPSA1254" && without_details("10.0.0.1") == "<address>" && without_details("ABCDE12345") == "ABCDE12345");

  const std::vector<std::string> bad = problems("[INFO] [RNPS] [nexHEN] BetterPS5 look: row game: PPSA12544 Secret Game\n"
                                                "[INFO] [RNPS] [nexHEN] BetterPS5 tiles game: 3 tiles; PPSA12544 Secret Game\n"
                                                "[ERROR] [Mono] Method not found: A::B\n[ERROR] [Mono] Method not found: A::B\n"
                                                "[WARN] [Tabs] Not a move: PPSA12544 x\n"
                                                "[INFO] [RNPS] [nexHEN] BetterPS5 look: module 12: TypeError in PPSA12544\n"
                                                "[ERROR] [Store] libSceNet.sprx is missing (0x1)\n[INFO] [Store] The mounter on move PPSA12544: no\n");
  assert(joined(bad) == "[ERROR] [Mono] Method not found: A::B, [INFO] [RNPS] [nexHEN] BetterPS5 look: module 12: TypeError in <app>, [ERROR] [Store] libSceNet.sprx is missing (0x1)");
  std::string many;
  for (int i = 0; i < 99; ++i)
    many += "[WARN] [Mono] " + std::to_string(i) + "\n";
  assert(problems(many).size() == 60);

  const std::string run = std::string(kRun) + "1\n", done = std::string(kDone) + "\n";
  assert(unfinished("").empty() && unfinished(run + "a\n" + done).empty() && unfinished(run + "a\nStarting kstuff\n\n") == "Starting kstuff");
  assert(unfinished(run + done + run + "b") == "b" && unfinished(run + "a\n" + done + "questions\n").empty());
  puts("report ok");
}
