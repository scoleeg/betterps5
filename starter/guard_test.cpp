// g++ -std=c++20 guard_test.cpp -o guard_test && ./guard_test
#undef NDEBUG
#include "guard.h"

#include <cassert>
#include <cstdio>

int main() {
  assert(kstuff_for(0x1442) == Kstuff::New && kstuff_for(0x1400) == Kstuff::New && kstuff_for(0x1360) == Kstuff::Old && kstuff_for(0x0800) == Kstuff::Old);
  assert(kstuff_for(0x0761) == Kstuff::None && kstuff_for(0x0403) == Kstuff::None && kstuff_for(0x1443) == Kstuff::None && kstuff_for(0) == Kstuff::None);
  assert(tested(0x1442) && !tested(0x1440) && !tested(0x1240));

  MenuState s;
  assert(next_step(s, false, false) == MenuStep::Add && s.crashes == 0);   // first load
  s.pid = 59, s.born = 1000;
  assert(next_step(s, true, false) == MenuStep::Watch && s.crashes == 0);  // still running
  assert(next_step(s, false, true) == MenuStep::Add && s.crashes == 0);    // restarted by rest mode
  assert(next_step(s, false, false) == MenuStep::Add && s.crashes == 1);   // first crash
  s.pid = 70, s.born = 2000;
  assert(next_step(s, true, false) == MenuStep::Watch && s.crashes == 1);
  MenuState again;
  assert(load_state(save_state(s), again) && again.crashes == 1 && again.pid == 70 && again.born == 2000);
  assert(next_step(again, false, false) == MenuStep::Off && again.crashes == 2);  // second crash
  assert(next_step(again, true, true) == MenuStep::Off);                   // and it stays off
  MenuState off;
  assert(load_state(save_state(again), off) && next_step(off, false, false) == MenuStep::Off);  // also when loaded again
  MenuState fresh, bad;
  assert(load_state("", fresh) && fresh.pid == 0 && fresh.crashes == 0);
  assert(!load_state("abc", bad) && !load_state("1 2", bad) && !load_state("-1 2 3", bad) && bad.pid == 0);
  assert(kstuff_needs(0, 120) == 30 && kstuff_needs(12, 120) == 18 && kstuff_needs(29, 120) == 1);
  assert(kstuff_needs(30, 120) == 0 && kstuff_needs(5000, 9000) == 0);       // loaded long ago, by us or someone else
  assert(kstuff_needs(-1, 120) == 30 && kstuff_needs(-4000, 120) == 30);     // no process to look at, or a start time that makes no sense
  assert(kstuff_needs(86400, 120) == 30);                                    // older than the console is on
  puts("guard ok");
}
