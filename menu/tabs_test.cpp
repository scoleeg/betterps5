#include "tabs.h"
#undef NDEBUG
#include <cassert>

int main() {
  auto after = [](const char *saved, const char *move) {
    std::string text = tabs_with_move(saved, move);
    return text.empty() ? text : nlohmann::json::parse(text).dump();
  };
  assert(after("", "PPSA99361 games") == R"({"PPSA99361":"games"})");  // no file yet
  assert(after("{broken", "PPSA99361 hidden") == R"({"PPSA99361":"hidden"})");
  assert(after(R"({"PPSA99361":"games","CUSA00001":"media"})", "PPSA99361 emulators") ==
         R"({"CUSA00001":"media","PPSA99361":"emulators"})");
  assert(after(R"({"PPSA99361":"games","tools":"on"})", "PPSA99361 auto") == R"({"tools":"on"})");
  assert(after("{}", "PPSA99361 auto") == "{}");
  assert(after(R"({"PPSA99361":"games"})", "tools on") == R"({"PPSA99361":"games","tools":"on"})");
  assert(after("{}", "filenames on") == R"({"filenames":"on"})");
  assert(after(R"({"tidy":"on"})", "tidy off") == R"({"tidy":"off"})");
  assert(after(R"({"PPSA99361":"games"})", "shop PPSA99000") == R"({"PPSA99361":"games","shop":"PPSA99000"})");
  assert(after(R"({"shop":"PPSA99000"})", "shop auto") == "{}");
  assert(after("{}", "background pink") == R"({"background":"pink"})");
  assert(after(R"({"background":"pink"})", "background auto") == "{}");
  for (const char *bad : {"background on", "background games", "background teal", "", "PPSA99361", "PPSA99361 store", "PPSA9936 games", "PPSA993611 games", "ppsa99361 games",
                          "../../etc games", "PPSA99361 games x", "PPSA99361 gamesgamesgamesgames", "PPSA99361 on", "advanced on", "tools games", "tools auto", "filenames games", "shop on", "shop games", "shop PPSA9900", "PPSA99361 PPSA99000"})
    assert(after("{}", bad).empty());
  puts("tabs ok");
}
