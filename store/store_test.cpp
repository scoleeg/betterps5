// Needs miniz: see build.sh. Runs on the PC.
#undef NDEBUG
#include "backup.h"
#include "feedback.h"
#include "key.h"
#include "mounter.h"
#include "pages.h"
#include "payloads.h"
#include "update.h"
#include "parts.h"
#include "serve.h"

#include <algorithm>
#include <cassert>
#include <filesystem>
#include <fstream>
#include <thread>
#include <unistd.h>

namespace fs = std::filesystem;

// tweetnacl asks for this to make a key, which only happens here.
extern "C" void randombytes(unsigned char *to, unsigned long long size) {
  std::ifstream("/dev/urandom", std::ios::binary).read((char *)to, (std::streamsize)size);
}

static std::string make(const fs::path &path, std::vector<std::pair<std::string, std::string>> files) {
  mz_zip_archive zip{};
  assert(mz_zip_writer_init_file(&zip, path.c_str(), 0));
  for (auto &[name, text] : files)
    assert(mz_zip_writer_add_mem(&zip, name.c_str(), text.data(), text.size(), MZ_BEST_SPEED));
  assert(mz_zip_writer_finalize_archive(&zip) && mz_zip_writer_end(&zip));

  // miniz won't write a name that starts with a slash, so "#" becomes one afterwards.
  if (std::none_of(files.begin(), files.end(), [](const auto &file) { return file.first.starts_with('#'); }))
    return path;

  std::ifstream in(path, std::ios::binary);
  std::string bytes((std::istreambuf_iterator<char>(in)), {});
  std::replace(bytes.begin(), bytes.end(), '#', '/');
  std::ofstream(path, std::ios::binary) << bytes;
  return path;
}

int main() {
  const fs::path dir = fs::temp_directory_path() / ("betterps5-store-" + std::to_string(getpid()));
  const std::string id = "PPSA00001", app = id + "/eboot.bin", info = id + "/sce_sys/param.json";
  int round = 0;
  umask(0); // like the helper
  fs::create_directory(dir);

  auto unpack = [&](std::vector<std::pair<std::string, std::string>> files) {
    const fs::path out = dir / std::to_string(++round);
    fs::create_directory(out);
    const std::string problem = unpack_app(make(dir / "a.zip", files), id, out);
    if (!problem.empty()) {
      assert(fs::is_empty(out)); // refused before anything was written
      assert(!fs::exists(dir / "evil"));
    }
    return problem;
  };

  Sha256 abc;
  abc.add((const uint8_t *)"abc", 3);
  assert(abc.hex() == "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert(Sha256().hex() == "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  std::ofstream(dir / "million") << std::string(1000000, 'a');
  assert(sha256_file(dir / "million") == "cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0");
  assert(sha256_file(dir / "missing").empty());
  Sha256 uneven;
  const std::string many_a(1000000, 'a');
  for (size_t at = 0, step = 1; at < many_a.size(); at += step, step = step % 200 + 7)
    uneven.add((const uint8_t *)many_a.data() + at, std::min(step, many_a.size() - at));
  assert(uneven.hex() == "cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0");

  assert(unpack({{app, "program"}, {info, "{}"}, {id + "/a/b/c.txt", "deep"}}).empty());
  std::string deep;
  std::ifstream(dir / "1" / id / "a/b/c.txt") >> deep;
  assert(deep == "deep");
  assert(fs::status(dir / "1" / app).permissions() == fs::perms::all);

  assert(!unpack({{app, ""}, {info, ""}, {id + "/../../evil", "x"}}).empty());
  assert(!unpack({{app, ""}, {info, ""}, {"#evil", "x"}}).empty());
  assert(!unpack({{app, ""}, {info, ""}, {id + "/..\\evil", "x"}}).empty());
  // Files next to the app's folder are left out, whatever the folder is called and however deep it is.
  const auto only_app = [&](const std::string &in, const std::vector<std::pair<std::string, std::string>> &more) {
    std::vector<std::pair<std::string, std::string>> files = {{in + "/eboot.bin", "right"}, {in + "/sce_sys/param.json", "{}"}, {in + "/a/b.txt", "x"}};
    files.insert(files.end(), more.begin(), more.end());
    const bool fine = unpack(files).empty();
    const fs::path out = dir / std::to_string(round);
    return fine && fs::file_size(out / id / "eboot.bin") == 5 && fs::exists(out / id / "a/b.txt") &&
           std::distance(fs::directory_iterator(out), fs::directory_iterator()) == 1 && std::distance(fs::directory_iterator(out / id), fs::directory_iterator()) == 3;
  };
  assert(only_app(id, {{"README.txt", "x"}, {"licenses/a.txt", "x"}, {"PPSA00002/eboot.bin", "x"}}));
  assert(only_app("app-v1.0", {}) && only_app("app-v1.0/" + id, {{"app-v1.0/readme", "x"}}));
  assert(only_app("x/" + id, {{"other/eboot.bin", "wrong one"}, {"other/sce_sys/param.json", "{}"}}));
  assert(!unpack({{"a/eboot.bin", ""}, {"a/sce_sys/param.json", ""}, {"b/eboot.bin", ""}, {"b/sce_sys/param.json", ""}}).empty());
  assert(!unpack({{"x/" + app, ""}, {"x/" + info, ""}, {"y/" + app, ""}, {"y/" + info, ""}}).empty());
  assert(!unpack({{"eboot.bin", ""}, {"sce_sys/param.json", ""}}).empty() && !unpack({{"a/eboot.bin", ""}, {"b/sce_sys/param.json", ""}}).empty());
  assert(!unpack({{app, "no param.json"}}).empty());
  assert(!unpack({}).empty());

  // How far a download got.
  {
    Parts parts(3);
    assert(!parts.finished(0) && !parts.done());
    parts.begin(10); // 0-2, 3-5, 6-9
    assert(parts.start(1) == 3 && parts.end(1) == 6 && parts.end(2) == 10 && !parts.done());
    parts.at = {3, 4, 6};
    assert(parts.finished(0) && !parts.finished(1) && parts.done() == 4);
    const std::string notes = dir / "notes", key(64, 'a');
    parts.save(notes, key);
    Parts later(8);
    assert(!later.load(notes, std::string(64, 'b'), 4) && !later.load(notes, "", 4) && !later.load(notes, key, 3) && !later.load(dir / "none", key, 4) && later.at.size() == 8);
    assert(later.load(notes, key, 4) && later.total == 10 && later.at == parts.at && later.done() == 4);
    for (const char *bad : {"", " 10 3 3 4 6", " 10 3 3 7 6 end", " 10 3 3 2 6 end", " 0 3 0 0 0 end", " 10 0 end", " 10 99999999 1 end", " 10 3 -1 4 6 end"}) {
      std::ofstream(notes) << key << bad;
      assert(!later.load(notes, key, 100) && later.at == parts.at);
    }
  }

  // Many files at once: each one right, the progress only goes up and ends at the total.
  std::vector<std::pair<std::string, std::string>> crowd = {{app, std::string(3000000, 'p')}, {info, "{}"}, {id + "/empty", ""}};
  for (int i = 0; i < 600; ++i)
    crowd.push_back({id + "/d" + std::to_string(i % 7) + (i % 3 ? "/x/" : "/") + std::to_string(i), std::string((size_t)i * 13, char('a' + i % 26))});
  const std::string crowd_zip = make(dir / "crowd.zip", crowd);
  uint64_t so_far = 0, full = 0;
  fs::create_directory(dir / "crowd");
  assert(unpack_app(crowd_zip, id, dir / "crowd", [&](uint64_t now, uint64_t all) { assert(now >= so_far); so_far = now, full = all; return true; }).empty());
  assert(so_far == full && full > 3000000);
  for (const auto &[name, text] : crowd) {
    std::ifstream in(dir / "crowd" / name, std::ios::binary);
    assert(in && std::string((std::istreambuf_iterator<char>(in)), {}) == text);
    assert(fs::status(dir / "crowd" / name).permissions() == fs::perms::all);
  }
  fs::create_symlink(dir / "million", dir / "crowd" / id / "link");
  fs::create_directory_symlink(dir / "1", dir / "crowd" / id / "folder link");
  remove_all(dir / "crowd");
  assert(!fs::exists(dir / "crowd") && fs::exists(dir / "million") && fs::exists(dir / "1" / app));

  int calls = 0;
  fs::create_directory(dir / "crowd");
  assert(unpack_app(crowd_zip, id, dir / "crowd", [&](uint64_t, uint64_t) { return ++calls < 5; }) == "stopped" && calls == 5);
  remove_all(dir / "crowd");
  fs::create_directory(dir / "crowd");
  assert(unpack_app(make(dir / "twice.zip", {{app, "a"}, {info, "{}"}, {id + "/same", "a"}, {id + "/same", "b"}}), id, dir / "crowd") == "broken");

  // A damaged file inside a real zip.
  const std::string good = make(dir / "b.zip", {{app, std::string(5000, 'x')}, {info, "{}"}});
  std::fstream zip(good, std::ios::in | std::ios::out | std::ios::binary);
  zip.seekp(30 + app.size() + 4), zip << "????"; // behind the first header, in the packed data
  zip.close();
  fs::create_directory(dir / "bad");
  assert(!unpack_app(good, id, dir / "bad").empty());
  std::ofstream(dir / "c.zip") << "not a zip";
  assert(!unpack_app(dir / "c.zip", id, dir / "bad").empty());

  assert(newer("1.2.0", "01.001.000") && !newer("1.2.0", "01.002.000") && !newer("01.002.000", "1.2") && newer("1.000.440", "1.000.420"));
  assert(!newer("1.0", "1.0.1") && newer("1.0.1", "1.0") && !newer("", "") && !newer("beta", "1"));

  // The whole way, with a copy instead of a download.
  auto put = [](const fs::path &path, const std::string &text) { fs::create_directories(path.parent_path()); std::ofstream(path) << text; };
  auto read = [](const fs::path &path) { std::ifstream in(path); return std::string((std::istreambuf_iterator<char>(in)), {}); };
  auto details = [](const std::string &version) { return "{\"contentVersion\":\"" + version + "\"}"; };
  const std::string sum = sha256_file(make(dir / "app.zip", {{app, std::string(300000, 'x')}, {info, details("01.002.000")}, {id + "/assets/new.png", "new"}, {id + "/readme.txt", "two"}}));
  const uint64_t size = fs::file_size(dir / "app.zip");
  static Installer store;
  static std::string mode, asked, open_app;
  store.work = dir / "work", store.homebrew = dir / "homebrew", store.tiles = dir / "tiles", store.tile_seconds = 1, store.patience = 1;
  store.apps = {{"PPSA00001", "One", "good", sum, "1.2", size, 300000},
                {"PPSA00003", "Changed", "good", "00", "1.2", size, 1},
                {"PPSA00004", "Small", "good", sum, "1.2", size - 1, 1},
                {"PPSA00005", "Huge", "good", sum, "1.2", 1, uint64_t(1) << 60}};
  int fetches = 0;
  store.fetch = [&](const std::string &, const std::string &path, const std::string &, const Installer::Progress &progress) {
    ++fetches;
    if (mode == "cut" || (mode == "rotten" && fetches == 1)) { // half a file, or one that is wrong
      std::ofstream(path) << "half";
      std::ofstream(path + ".parts") << "x";
      return mode == "rotten";
    }
    if (mode == "offline")
      return false;
    fs::copy_file(dir / "app.zip", path, fs::copy_options::overwrite_existing);
    if (mode == "slow")
      while (progress(1, size))
        usleep(1000);
    if (progress(fs::file_size(path), size))
      return true;
    fs::remove(path); // stopped, so the real one doesn't keep it
    return false;
  };
  store.mounter = [&](const std::string &what, const std::string &which) -> std::string {
    asked += what + " ";
    if (mode == "refuses")
      return "game_active";
    if (what == "uninstall" && mode != "forgets")
      fs::remove_all(store.tiles + "/" + which);
    return "";
  };
  store.running = [](const std::string &which) { return which == open_app; };
  fs::create_directory(store.tiles);
  const std::string home = store.homebrew + "/" + id, tile = store.tiles + "/" + id;
  auto idle = [&] {
    for (int i = 0; i < 8000 && store.status().find("\"idle\"") == std::string::npos; ++i)
      usleep(1000);
    assert(fs::is_empty(store.work)); // nothing left behind, however it ended
  };
  auto why = [&](const std::string &which) { const auto ended = nlohmann::json::parse(store.status())["ended"]; return ended.contains(which) ? ended[which]["why"].get<std::string>() : "none"; };
  auto failed = [&](const char *which, const char *reason) { assert(store.install(which)); idle(); return why(which) == reason; };
  auto removed = [&](const char *reason) { asked = ""; assert(store.remove(id)); idle(); return why(id) == reason; };

  store.clean();
  { // a folder that can't be moved right now gets another try, one that isn't there doesn't
    const std::string from = home + "/mv-a", to = home + "/mv-b";
    fs::create_directories(from); fs::create_directories(to + "/busy");
    std::thread free([&] { usleep(400000); fs::remove_all(to); });
    assert(moved(from, to) && !fs::exists(from) && fs::exists(to) && !moved(from, to));
    free.join(); fs::remove_all(to);
  }
  assert(!store.install("PPSA09999") && !store.remove("") && store.status().find("idle") != std::string::npos);
  mode = "offline";
  assert(failed("PPSA00001", "network"));
  mode = "";
  assert(failed("PPSA00003", "changed") && failed("PPSA00004", "network") && failed("PPSA00005", "space") && removed("elsewhere"));

  // The queue: one after another, each once, and one that waits can be taken out.
  mode = "slow";
  for (const char *which : {"PPSA00001", "PPSA00003", "PPSA00004", "PPSA00003", "PPSA00001"})
    assert(store.install(which));
  usleep(50000);
  assert(nlohmann::json::parse(store.status())["waiting"].dump() == "[\"PPSA00003\",\"PPSA00004\"]" && why("PPSA00003") == "none");
  store.stop("PPSA00004");
  mode = "offline"; // for the next one, the slow one goes on
  store.stop("PPSA00001");
  idle();
  assert(why("PPSA00001") == "stopped" && why("PPSA00003") == "network" && why("PPSA00004") == "none");

  // A download that broke off stays for the next try and over a restart, but not for ever.
  mode = "cut";
  assert(store.install(id));
  while (why(id) == "none") usleep(1000);
  const fs::path half = store.work + "/download.zip";
  assert(why(id) == "network" && fs::exists(half) && fs::exists(half.string() + ".parts"));
  fs::create_directory(store.work + "/rubbish");
  store.clean();
  assert(fs::exists(half) && fs::exists(half.string() + ".parts") && !fs::exists(store.work + "/rubbish"));
  fs::last_write_time(half.string() + ".parts", fs::file_time_type::clock::now() - std::chrono::days(8));
  store.clean();
  assert(fs::is_empty(store.work));

  // A continued one that turns out wrong is fetched again from the start, once.
  std::ofstream(half) << "half", std::ofstream(half.string() + ".parts") << "x";
  mode = "rotten", fetches = 0;
  assert(failed("PPSA00001", "no_tile") && fetches == 2 && removed(""));

  mode = "";
  assert(!fs::exists(home));
  asked = "";
  assert(failed("PPSA00001", "no_tile") && asked == "scan "); // the files are there, the mounter didn't answer
  struct stat fresh;
  assert(!stat((home + "/sce_sys").c_str(), &fresh) && fresh.st_mtime > time(nullptr) + 30); // so the mounter doesn't wait
  assert(fs::exists(store.homebrew + "/" + app) && store.installed(store.apps[0]) && store.version(store.apps[0]) == "01.002.000");
  assert(failed("PPSA00001", "exists"));
  assert(removed("") && asked.empty() && !fs::exists(home)); // no tile, so nothing to ask
  std::thread([=] { while (!fs::exists(home)) usleep(1000); fs::create_directory(tile); }).detach();
  assert(failed("PPSA00001", ""));

  // Updating: the user's own files stay, the app's are the new ones.
  auto older = [&] {
    fs::remove_all(home), fs::create_directories(tile);
    put(home + "/eboot.bin", "old"), put(home + "/sce_sys/param.json", details("01.001.009")), put(home + "/sce_sys/old.dds", "x");
    put(home + "/readme.txt", "one"), put(home + "/assets/mine.png", "mine"), put(home + "/saves/deep/1.sav", "save"), put(home + "/settings.ini", "mine");
    fs::create_symlink("/etc", home + "/link");
  };
  auto is_new = [&] {
    return fs::file_size(home + "/eboot.bin") == 300000 && read(home + "/readme.txt") == "two" && read(home + "/assets/new.png") == "new" && !fs::exists(home + "/sce_sys/old.dds");
  };
  auto has_mine = [&] { return read(home + "/assets/mine.png") == "mine" && read(home + "/saves/deep/1.sav") == "save" && read(home + "/settings.ini") == "mine" && fs::is_symlink(home + "/link"); };
  older();
  assert(store.outdated(store.apps[0]));
  for (const char *problem : {"offline", "refuses"}) {
    mode = problem;
    assert(failed("PPSA00001", mode == "offline" ? "network" : "busy") && read(home + "/eboot.bin") == "old" && has_mine());
  }
  mode = "", open_app = id;
  assert(failed("PPSA00001", "open") && removed("open") && read(home + "/eboot.bin") == "old" && has_mine());
  open_app = "", asked = "";
  assert(failed("PPSA00001", "") && asked == "unmount " && is_new() && has_mine() && !store.outdated(store.apps[0]));

  // The PS5 went off in the middle of an update: before the new version was in place, and after.
  older(), fs::rename(home, dir / "work" / ("old-" + id)), put(dir / "work/download.zip", "half"), put(dir / "work" / id / "eboot.bin", "half");
  store.clean();
  assert(fs::is_empty(store.work) && read(home + "/eboot.bin") == "old" && has_mine());
  fs::rename(home, dir / "work" / ("old-" + id));
  assert(unpack_app(dir / "app.zip", id, store.homebrew).empty());
  store.clean();
  assert(fs::is_empty(store.work) && is_new() && has_mine());

  // Going back: only from the newest one, and only when there is an older one. The version they left isn't offered again.
  static std::string left_one;
  store.left = [](const App &one) { return one.inside == left_one; };
  fs::copy_file(dir / "app.zip", dir / "two.zip");
  const std::string first = sha256_file(make(dir / "app.zip", {{app, "first"}, {info, details("01.001.000")}, {id + "/readme.txt", "one"}}));
  assert(!store.can_go_back(store.apps[0]) && !store.go_back(id));
  store.apps[0].older = {{id, "One", "good", first, "1.1", fs::file_size(dir / "app.zip"), 5}};
  assert(store.can_go_back(store.apps[0]) && !store.gone_back(store.apps[0]));
  auto went = [&](const char *reason) { assert(store.go_back(id)); idle(); return why(id) == reason; };
  for (const char *problem : {"offline", "refuses"}) {
    mode = problem;
    assert(went(mode == "offline" ? "network" : "busy") && is_new() && has_mine());
  }
  mode = "", asked = "", left_one = "1.2";
  assert(went("") && asked == "unmount " && read(home + "/eboot.bin") == "first" && has_mine() && nlohmann::json::parse(store.status())["ended"][id]["kind"] == "back");
  assert(store.gone_back(store.apps[0]) && !store.outdated(store.apps[0]) && !store.can_go_back(store.apps[0]) && failed("PPSA00001", "exists"));
  store.apps[0].inside = "1.3"; // a newer one is offered again
  assert(store.outdated(store.apps[0]) && !store.gone_back(store.apps[0]));
  store.apps[0].inside = "1.2", store.apps[0].older = {}, left_one = "";
  fs::rename(dir / "two.zip", dir / "app.zip");
  assert(failed("PPSA00001", "") && is_new() && has_mine());

  // Removing. When the mounter won't, or the tile stays, the app is put back whole.
  for (const char *problem : {"refuses", "forgets"}) {
    mode = problem;
    assert(removed("busy") && is_new() && has_mine() && fs::exists(tile));
  }
  fs::rename(home, dir / "work" / ("bye-" + id)); // off in the middle: the tile is still there
  store.clean();
  assert(fs::is_empty(store.work) && is_new() && has_mine());
  fs::rename(home, dir / "work" / ("bye-" + id)), fs::remove_all(tile); // off after the tile was gone
  store.clean();
  assert(fs::is_empty(store.work) && !fs::exists(home));
  older(), mode = "";
  assert(removed("") && asked == "uninstall " && !fs::exists(home) && !fs::exists(tile) && fs::exists("/etc/passwd") && !store.installed(store.apps[0]));

  older();

  // The list. A bad app is left out, whatever is wrong with it, and the good ones stay.
  const std::string sha(64, 'a');
  auto entry = [&](std::string id, std::string more = "", std::string url = "https://x/a.zip", std::string sum = "", std::string size = "5") {
    return "{\"id\":\"" + id + "\",\"name\":\"A \\\"b\\\"\",\"url\":\"" + url + "\",\"sha256\":\"" + (sum.empty() ? sha : sum) + "\",\"size\":" + size + more + "}";
  };
  const List few("{\"apps\":[" + entry("PPSA00001", ",\"tab\":\"games\",\"inside\":\"1.1.10\"") + "," + entry("../../etc") + "," + entry("PPSA0000/") + "," + entry("PPSA00002", "", "http://x/a.zip") +
                 "," + entry("PPSA00002", "", "https://x", "short") + "," + entry("PPSA00002", "", "https://x", std::string(64, 'G')) + "," + entry("PPSA00002", "", "https://x", "", "0") + "," +
                 entry("PPSA00002", "", "https://x", "", "\"5\"") + ",7,null,{}," + entry("PPSA00009") + "]}");
  const std::string old_one = "{\"url\":\"https://x/o.zip\",\"sha256\":\"" + sha + "\",\"size\":3,\"inside\":\"1.0\"}";
  const List backs("{\"apps\":[" + entry("PPSA00001", ",\"inside\":\"01.001.009\",\"older\":" + old_one) + "," + entry("PPSA00002", ",\"older\":{\"url\":\"http://x\"}") + "," + entry("PPSA00003", ",\"older\":7") + "]}");
  assert(backs.apps.size() == 3 && backs.apps[0].older[0].size == 3 && backs.apps[0].older[0].id == "PPSA00001" && backs.apps[1].older.empty() && backs.apps[2].older.empty());
  const nlohmann::json offered = nlohmann::json::parse(backs.answer(store, {}, "PPSA00001"));
  assert(offered["apps"][0]["back"] == true && offered["apps"][0]["update"] == false && offered["apps"][1]["back"] == false && offered["apps"][0]["gone_back"] == false && offered["ask"] == "PPSA00001");
  assert(few.apps.size() == 2 && few.apps[1].id == "PPSA00009" && few.all["apps"].size() == 2);
  const nlohmann::json told = nlohmann::json::parse(few.answer(store, {}));
  assert(told["apps"][0]["installed"] == true && told["apps"][1]["installed"] == false && told["apps"][0]["tab"] == "games");
  assert(told["apps"][0]["update"] == true && told["apps"][0]["ours"] == true && told["apps"][1]["update"] == false && told["apps"][1]["ours"] == false && told["free"] > 0);
  for (const char *bad : {"", "nonsense", "[]", "{}", "{\"apps\":{}}", "{\"apps\":"})
    assert(List(bad).apps.empty() && !List(bad).answer(store, {}).empty());

  // The question: after 5 minutes of use, once per version, one a week, and the app asked about longest ago first.
  const std::string notes = dir / "feedback.json";
  {
    Feedback say(notes, "14.42");
    const int64_t day = 86400, start = 1000 * day;
    const Feedback::Versions both = {{"PPSA00001", "1.0"}, {"PPSA00002", "1.0"}};
    auto use = [&](const Feedback::Versions &which, int minutes = 5) { while (minutes--) say.minute(which); };
    use(both, 4);
    assert(say.question(both, start).empty() && !fs::exists(notes));
    use(both, 1);
    assert(say.question({}, start).empty() && say.question(both, start) == "PPSA00001" && say.question(both, start).empty() && say.question(both, start + 6 * day).empty());
    assert(say.question(both, start + 7 * day) == "PPSA00002" && say.question(both, start + 99 * day).empty()); // both were asked, also without an answer
    const Feedback::Versions next = {{"PPSA00001", "1.1"}, {"PPSA00002", "1.1"}};
    use({{"PPSA00002", "1.1"}}), use({{"PPSA00001", "1.1"}});
    assert(say.question(next, start + 100 * day) == "PPSA00001");
    assert(say.question(next, start).empty() && say.question(next, start + 6 * day).empty() && say.question(next, start + 7 * day) == "PPSA00002"); // the clock was set back
    say.answer("PPSA00001", "1.1", true), say.answer("PPSA00002", "1.1", true), say.answer("PPSA00001", "1.1", false), say.leave("PPSA00001", "1.1");
  }
  {
    Feedback again(notes, "14.42"); // after a restart
    const nlohmann::json kept = nlohmann::json::parse(read(notes));
    assert(kept["answers"].size() == 2 && kept["answers"][1].dump() == "{\"app\":\"PPSA00001\",\"firmware\":\"14.42\",\"version\":\"1.1\",\"works\":false}");
    assert(again.left("PPSA00001", "1.1") && !again.left("PPSA00001", "1.2") && !again.left("PPSA00002", "1.1") && !again.left("PPSA00009", ""));
    assert(again.question({{"PPSA00001", "1.0"}}, int64_t(2000) * 86400).empty() && again.left("PPSA00001", "1.1")); // the older one is on it now
  }
  for (const char *bad : {"", "nonsense", "[]", "{}", "{\"last\":\"x\",\"apps\":{},\"answers\":[]}", "{\"last\":0,\"apps\":{\"PPSA00001\":5},\"answers\":[]}", "{\"last\":0,\"apps\":{\"PPSA00001\":{\"used\":1}},\"answers\":[]}", "{\"last\":0,\"apps\":{},\"answers\":[7]}"}) {
    std::ofstream(notes) << bad;
    Feedback say(notes, "14.42");
    say.minute({{"PPSA00001", "1.0"}}), say.answer("PPSA00001", "1.0", true);
    assert(say.question({{"PPSA00001", "1.0"}}, 1).empty() && nlohmann::json::parse(read(notes))["answers"].size() == 1);
  }

  // The small functions. An answer of a time server: 2026-12-31 11:00:00 is 4007703600 there.
  uint8_t packet[48] = {0x24, 2};
  const uint32_t stamp = 4007703600u;
  for (int i = 0; i < 4; ++i)
    packet[40 + i] = uint8_t(stamp >> (24 - 8 * i));
  assert(server_time(packet, 48) == 1798714800 && !server_time(packet, 47));
  packet[0] = 0xe4; // it says itself that its clock isn't right
  assert(!server_time(packet, 48));
  packet[0] = 0x24, packet[1] = 0;
  assert(!server_time(packet, 48));
  packet[1] = 2, packet[40] = 0, packet[41] = 0x10, packet[42] = packet[43] = 0;
  assert(server_time(packet, 48) == 2087027072); // in 2036 it starts over
  {
    int target = 91, ticks = 0, sets = 0;
    int64_t clock = 1000, internet = 0;
    bool working = false, broken = false;
    const std::string file = dir / "settings.json";
    auto state = [](bool cool, bool fps = false) {
      auto word = [](bool yes) { return std::string(yes ? "true" : "false"); };
      return "{\"cool\":" + word(cool) + ",\"fps\":" + word(fps) + ",\"heat\":false,\"low\":false,\"memory\":false,\"speed\":false}";
    };
    auto connect = [&](Care &care) {
      care.busy = [&] { return working; };
      care.stay_awake = [&] { ++ticks; };
      care.internet_time = [&] { return internet; };
      care.now = [&] { return clock; };
      care.set_time = [&](int64_t right) { clock = right, ++sets; return true; };
      care.fan = [&] { return target; };
      care.set_fan = [&](int wanted) { target = broken ? target : wanted; return !broken; };
      care.log = [](const std::string &) {};
    };
    Care care(file, dir / "fps");
    connect(care);
    auto rounds = [&](int count) { while (count--) care.round(); };
    assert(care.status() == state(false) && !care.turn("other", true));
    rounds(3);
    assert(!ticks && !sets && target == 91);
    working = true, rounds(4), working = false, rounds(4);
    assert(ticks == 4);
    // No internet at first: it asks again every five minutes. Then once an hour, and a minute doesn't matter.
    internet = 5000, rounds(11);
    assert(sets == 1 && clock == 5000);
    clock = 4940, rounds(200);
    assert(sets == 1);
    clock = 9000, rounds(121);
    assert(sets == 1 && clock == 9000); // ahead: never back
    clock = 4900, rounds(121);
    assert(sets == 2 && clock == 5000);
    assert(!care.turn("clock", false)); // no switch any more
    // The fan: on, kept on, and back to what this PS5 had.
    target = 77, broken = true;
    assert(care.turn("cool", true) && care.status() == state(false));
    broken = false;
    care.turn("cool", true);
    assert(target == Care::COOL && care.status() == state(true));
    target = 77, rounds(1);
    assert(target == Care::COOL);
    Care later(file, dir / "fps"); // our helper started again, the PS5 didn't
    connect(later);
    later.round();
    later.turn("cool", false);
    assert(target == 77 && later.status() == state(false));
    target = 55, later.turn("cool", true), later.round();
    assert(target == 55); // even cooler, by someone else
    later.turn("cool", false);
    assert(target == 55);
    // The menu looks for a file.
    later.turn("fps", true);
    assert(fs::exists(dir / "fps") && later.status() == state(false, true));
    later.turn("fps", false);
    assert(!fs::exists(dir / "fps") && later.status() == state(false));
    // What else it shows is kept while it is off, and is in that file while it is on.
    later.turn("heat", true);
    assert(!fs::exists(dir / "fps"));
    later.turn("fps", true), later.turn("low", true);
    assert(read_file(dir / "fps", 100) == "heat low ");
    later.turn("heat", false);
    assert(read_file(dir / "fps", 100) == "low " && nlohmann::json::parse(Care(file, dir / "fps").status())["low"] == true);

    // Our settings on a drive and back, and the logs.
    const std::string drive = dir / "usb", menu = dir / "tabs.json";
    fs::create_directories(drive);
    assert(back_up("", menu, later) == R"({"ok":false,"why":"no_drive"})" && restore("", later) == said("no_drive") && save_logs("", {}) == said("no_drive"));
    assert(restore(drive, later) == said("no_backup"));
    std::ofstream(menu) << R"({"PPSA99361":"games","shop":"PPSA99000"})";
    assert(back_up(drive, menu, later) == said(""));
    later.turn("low", false), later.turn("fps", false);
    assert(restore(drive, later) == R"({"menu":{"PPSA99361":"games","shop":"PPSA99000"},"ok":true})");
    assert(read_file(dir / "fps", 100) == "low ");
    for (const char *text : {"{", "[]", "{}", R"({"betterps5":1,"menu":[]})"}) {
      std::ofstream(drive + "/BetterPS5-backup/settings.json") << text;
      assert(restore(drive, later) == said("broken"));
    }
    std::ofstream(drive + "/BetterPS5-backup/settings.json") << R"({"betterps5":1,"menu":{},"helper":{"fps":false,"low":"x","other":true}})";
    assert(restore(drive, later) == R"({"menu":{},"ok":true})" && !fs::exists(dir / "fps"));
    assert(back_up(drive + "/gone", menu, later) == said("full"));
    fs::create_directories(dir / "logs");
    std::ofstream(dir / "logs/store.txt") << "one", std::ofstream(dir / "debug.log") << "two";
    assert(save_logs(drive, {dir / "logs", dir / "debug.log", dir / "nothing"}) == said(""));
    assert(read_file(drive + "/BetterPS5-logs/store.txt", 9) == "one" && read_file(drive + "/BetterPS5-logs/debug.log", 9) == "two");
    std::ofstream(file) << "{\"clock\":1,\"cool\":\"x\",\"fan\":900}";
    assert(Care(file, dir / "fps").status() == state(false));
  }

  // The online list, with a key made for this test. Only a newer one signed with our key gets in.
  unsigned char open_key[crypto_sign_PUBLICKEYBYTES], secret[crypto_sign_SECRETKEYBYTES], other[crypto_sign_SECRETKEYBYTES], ignored[crypto_sign_PUBLICKEYBYTES];
  crypto_sign_keypair(open_key, secret), crypto_sign_keypair(ignored, other);
  const std::string saved = dir / "list.signed", built_in = "{\"number\":5,\"apps\":[" + entry("PPSA00005") + "]}";
  auto numbered = [&](const std::string &number, const std::string &ids) { return "{\"number\":" + number + ",\"apps\":[" + ids + "]}"; };
  auto sign = [&](const std::string &text, const unsigned char *with) {
    std::string out(text.size() + crypto_sign_BYTES, 0);
    unsigned long long size;
    crypto_sign((unsigned char *)out.data(), &size, (const unsigned char *)text.data(), text.size(), with);
    return out;
  };
  auto offer = [&](const std::string &bytes) {
    return get_list([&](const std::string &path) { std::ofstream(path, std::ios::binary) << bytes; return true; }, built_in, saved, open_key);
  };
  auto in_use = [&] { const List now = newest(built_in, saved, open_key); return std::to_string(now.number) + " " + now.apps[0].id; };
  const std::string six = sign(numbered("6", entry("PPSA00006")), secret);
  std::string changed = six, forged = six;
  changed[changed.size() - 20] ^= 1, forged[3] ^= 1;
  assert(get_list([](const std::string &) { return false; }, built_in, saved, open_key) == "network" && in_use() == "5 PPSA00005");
  for (const std::string &bad : {std::string(), std::string(10, 'x'), std::string(5000, 'x'), changed, forged, six.substr(0, six.size() - 1), numbered("6", entry("PPSA00006")),
                                 sign(numbered("6", entry("PPSA00006")), other), sign("", secret), sign("nonsense", secret), sign(numbered("9", ""), secret), sign(numbered("9", entry("../../etc")), secret)})
    assert(offer(bad).starts_with("not signed") && !fs::exists(saved) && !fs::exists(saved + ".new") && in_use() == "5 PPSA00005");
  assert(offer(sign(numbered("4", entry("PPSA00004")), secret)).starts_with("older") && offer(sign(numbered("\"9\"", entry("PPSA00004")), secret)).starts_with("older") && in_use() == "5 PPSA00005");
  assert(offer(sign(numbered("5", entry("PPSA00004")), secret)).empty() && in_use() == "5 PPSA00005"); // the one we have
  assert(offer(six).empty() && in_use() == "6 PPSA00006" && !fs::exists(saved + ".new"));
  assert(offer(sign(numbered("5", entry("PPSA00005")), secret)).starts_with("older") && offer(changed).starts_with("not signed") && in_use() == "6 PPSA00006"); // the last good one stays
  assert(newest(numbered("7", entry("PPSA00007")), saved, open_key).number == 7);  // a newer BetterPS5 brings its own
  std::ofstream(saved, std::ios::binary) << changed;
  assert(in_use() == "5 PPSA00005"); // changed on the PS5 afterwards

  // A new BetterPS5: what is offered, what is refused, and which version starts.
  {
    const std::string root = dir / "update", file(300000, 'u'), sum = (std::ofstream(dir / "u.elf", std::ios::binary) << file, sha256_file(dir / "u.elf"));
    std::string served, sent = file;
    bool online = true, open = false;
    int looked = 0, got = 0;
    const auto note = [&](const std::string &version, const std::string &kind = "BetterPS5", const std::string &firmware = "14.42", const std::string &hash = "", const unsigned char *with = nullptr) {
      return sign(nlohmann::json{{"kind", kind}, {"version", version}, {"firmware", nlohmann::json::array({"8.00", firmware})}, {"url", "https://x/" + version}, {"sha256", hash.empty() ? sum : hash}, {"size", file.size()}, {"news", "Better \xff"}}.dump(-1, ' ', false, nlohmann::json::error_handler_t::replace), with ? with : secret);
    };
    const auto set_up = [&](Updater &one) {
      one.root = root, one.own = "0.9", one.firmware = "14.42", one.url = "note", one.key = open_key, one.playing = [&] { return open; }, one.log = [](const std::string &) {};
      one.fetch = [&](const std::string &url, const std::string &path, const std::string &, const Installer::Progress &progress) {
        const std::string &bytes = url == "note" ? (++looked, served) : (++got, sent);
        if (!online) return false;
        if (!(std::ofstream(path, std::ios::binary) << bytes)) return false;
        return progress(bytes.size(), bytes.size());
      };
      one.start();
    };
    const auto says = [](Updater &one, const char *what) { const auto now = nlohmann::json::parse(one.status())[what]; return now.is_string() ? now.get<std::string>() : now.dump(); };
    const auto pick = [&](const std::string &own = "0.9", const std::string &firmware = "14.42") { const Choice now = choose(root, own, open_key, firmware); return now.release.version + (now.failed.empty() ? "" : " not " + now.failed); };
    Updater one;
    set_up(one);
    assert(says(one, "step") == "none" && pick() == "");
    for (const std::string &bad : {std::string("x"), note("0.9"), note("0.8"), note("1.0", "list"), note("1.0", "BetterPS5", "9.00"), note("../1"), note("1.0."), note(""), note("1.0", "BetterPS5", "14.42", "short"), note("1.0", "BetterPS5", "14.42", "", other), six}) {
      served = bad;
      assert(one.look() && says(one, "step") == "none" && says(one, "ask") == "false" && !fs::exists(root + "/offer.signed"));
    }
    served = note("1.0");
    online = false;
    assert(!one.look() && says(one, "step") == "failed" && says(one, "why") == "network");
    online = true;
    assert(one.look() && says(one, "step") == "offer" && says(one, "version") == "1.0" && says(one, "ask") == "true");
    open = true, assert(says(one, "ask") == "false"), open = false; // not over a game
    // Once a day by the clock, which goes on in rest mode. A clock that was set back doesn't stop it.
    assert(due(1000, 0, 0) && !due(1000 + 86399, 1000, 86400) && due(1000 + 86400, 1000, 86400) && due(999, 1000, 86400));
    // Someone deleted the folder while BetterPS5 runs. That isn't "no internet", and it offers the same again.
    fs::remove_all(root), one.get();
    assert(says(one, "step") == "offer" && got == 0);
    fs::remove_all(root), assert(one.look() && says(one, "step") == "offer" && says(one, "ask") == "true");
    one.asked();
    assert(says(one, "ask") == "false" && one.look() && says(one, "ask") == "false"); // once per version
    online = false, assert(!one.look() && says(one, "step") == "offer"), online = true;
    { Updater later; online = false, set_up(later); assert(says(later, "step") == "offer"); online = true; } // after a restart without internet
    sent[5] = 'x';
    one.get();
    assert(says(one, "step") == "failed" && says(one, "why") == "broken" && !fs::exists(root + "/part") && pick() == "");
    online = false, one.get(), online = true;
    assert(says(one, "why") == "network");
    sent = file;
    one.get();
    assert(says(one, "step") == "ready" && says(one, "ask") == "true" && !fs::exists(root + "/part") && pick() == "1.0");
    one.asked();
    assert(says(one, "ask") == "false" && one.look() && says(one, "step") == "ready");
    assert(pick("1.0") == "" && pick("1.1") == "" && pick("0.9", "7.61") == "" && pick("0.9", "14.50") == ""); // it starts itself, a newer file stays, another PS5 refuses
    assert(pick() != "" && pick("0.9", "13.00") == pick() && pick("0.9", "8.00") == pick() && pick("0.9", "10.01") == pick());
    // The first start ended early: maybe the PS5 was only switched off, so it gets another one. Not a third. Trying it again from Settings starts over.
    for (int round = 0; round < 2; ++round) {
      assert(begins(root + "/1.0")), started(root, "1.0"), started(root, "0.9");
      assert(pick() == "1.0" && begins(root + "/1.0")), started(root, "1.0");
      assert(pick() == " not 1.0" && !fs::exists(root + "/0.9"));
      Updater later;
      set_up(later), later.again();
      assert(pick() == "1.0");
    }
    // Started, and it never ran for 3 minutes: said once, and the older one again. Then someone tries once more.
    assert(begins(root + "/1.0") && pick() == " not 1.0" && pick() == "");
    { Updater later; set_up(later); assert(says(later, "step") == "bad" && says(later, "ask") == "false"); later.again(); assert(says(later, "step") == "ready" && pick() == "1.0"); }
    assert(begins(root + "/1.0")), runs_well(root, "1.0"), runs_well(root, "0.9");
    assert(pick() == "1.0" && begins(root + "/1.0") && pick() == "1.0" && !fs::exists(root + "/0.9"));
    // The next one, from 1.0. It fails, and 1.0 takes over. The one after that cleans up what nobody needs.
    Updater two;
    set_up(two), two.own = "1.0", served = note("1.10"), two.start();
    assert(says(two, "step") == "none" && two.look()), two.get();
    assert(pick() == "1.10" && begins(root + "/1.10") && pick() == "1.0 not 1.10" && pick() == "1.0" && pick("1.0") == "");
    served = note("1.11"), assert(two.look()), two.get();
    assert(pick() == "1.11" && !fs::exists(root + "/1.10") && fs::exists(root + "/1.0"));
    std::ofstream(root + "/1.11/betterps5.elf", std::ios::app) << "x";
    assert(pick() == "1.0"); // changed on the PS5 afterwards
    fs::rename(root + "/1.0", root + "/7.0");
    assert(pick() == "" && looked > 10 && got == 5); // the note says 1.0
  }

  // The list we publish opens with the key inside BetterPS5.
  if (fs::exists("store/list.signed"))
    assert(!List(signed_list("store/list.signed", LIST_KEY)).apps.empty());

  { // Apps that aren't on our list, with the GitHub page someone chose for them.
    const std::string root = dir / "others", site = "https://github.com/", mine = "FAKE00001", new_one = "FAKE00002", letter(64, 'a'), other_sum(64, 'b');
    const List list("{\"apps\":[{\"id\":\"PPSA00009\",\"name\":\"Listed\",\"url\":\"https://x\",\"sha256\":\"" + letter + "\",\"size\":5}]}");
    assert(list.apps.size() == 1);
    static std::string sent;
    static int got = 0;
    static Installer shop;
    static Pages pages(root + "/pages.json", site);
    shop.work = root + "/work", shop.homebrew = root + "/homebrew", shop.tiles = root + "/tiles", shop.tile_seconds = 1, shop.patience = 1;
    fs::create_directories(root + "/tiles"), fs::create_directories(shop.homebrew);
    shop.fetch = [](const std::string &, const std::string &path, const std::string &, const Installer::Progress &) { ++got; return fs::copy_file(sent, path, fs::copy_options::overwrite_existing); };
    shop.mounter = [&](const std::string &what, const std::string &which) { if (what == "scan") fs::create_directories(shop.tiles + "/" + which); return std::string(); };
    shop.left = [](const App &one) { return pages.left(one); }, shop.have = [](const std::string &which) { return pages.have(which); };
    shop.landed = [](const App &one, const std::string &kind) { pages.landed(one, kind); };
    shop.clean();
    auto param = [](const std::string &which, const std::string &version, const std::string &name) {
      return nlohmann::json{{"titleId", which}, {"contentVersion", version}, {"localizedParameters", {{"defaultLanguage", "en-US"}, {"en-US", {{"titleName", name}}}}}}.dump();
    };
    auto have_app = [&](const std::string &which, const std::string &version, const std::string &name) { put(shop.homebrew + "/" + which + "/eboot.bin", "old"), put(shop.homebrew + "/" + which + "/sce_sys/param.json", param(which, version, name)); fs::create_directories(shop.tiles + "/" + which); };
    auto zipped = [&](const std::string &name, const std::string &which, const std::string &text) { return make(dir / name, {{"readme.txt", "x"}, {which + "/eboot.bin", text}, {which + "/sce_sys/param.json", param(which, "01.000.000", "New " + which)}}); };
    auto file = [&](const std::string &tag, const std::string &zip) { return nlohmann::json{{"tag", tag}, {"url", site + "some.one/App-x/releases/download/" + tag + "/a.zip"}, {"sha256", sha256_file(zip)}, {"size", fs::file_size(zip)}, {"news", "Faster"}}; };
    auto of = [&](const std::string &which) { for (const auto &one : pages.others(shop, list)) if (one["id"] == which) return one; return nlohmann::json::object(); };
    auto finish = [&](const std::string &which) { shop.apps = pages.apps(list); assert(shop.install(which)); while (shop.busy()) usleep(1000); return nlohmann::json::parse(shop.status())["ended"][which]["why"].get<std::string>(); };

    // What shows: not an app of our list, not a folder that says it is another app, not a folder without an app.
    have_app(mine, "01.000.000", "My app"), have_app("PPSA00009", "1", "Listed"), have_app("FAKE00003", "1", "Quiet"), fs::create_directories(shop.homebrew + "/GuZic");
    put(shop.homebrew + "/FAKE00004/sce_sys/param.json", param("FAKE00005", "1", "Odd")), put(shop.homebrew + "/NPXS40002/sce_sys/param.json", param("NPXS40002", "1", "Sony"));
    assert(pages.others(shop, list).size() == 2 && of(mine)["name"] == "My app" && of(mine)["version"] == "01.000.000" && of(mine)["page"] == "" && of(mine)["art"] == "" && of(mine)["icon"] == "");
    put(shop.homebrew + "/" + mine + "/sce_sys/icon0.png", "x");
    assert(of(mine)["icon"].get<std::string>().starts_with("file://" + shop.homebrew + "/" + mine + "/sce_sys/icon0.png?1"));

    // Only a file from that very page, with a checksum.
    const std::string one = zipped("v1.zip", mine, "first"), two = zipped("v2.zip", mine, "second"), moved_on = zipped("other.zip", new_one, "another");
    const nlohmann::json fine = {{"page", "some.one/App-x"}, {"pick", "a.zip"}, {"newest", file("v1.0", one)}};
    auto wrong = [&](auto change) { nlohmann::json bad = fine; change(bad); return pages.keep(mine, bad.dump(), "01.000.000") == "broken"; };
    assert(wrong([](auto &x) { x["page"] = "someone/else"; }) && wrong([](auto &x) { x["page"] = "some.one"; }) && wrong([](auto &x) { x["page"] = "some.one/../x"; }) && wrong([](auto &x) { x["newest"]["url"] = "https://evil/a.zip"; }));
    assert(wrong([&](auto &x) { x["newest"]["url"] = site + "some.one/App-x/releases/download/../../../evil/x/releases/download/a.zip"; }) && wrong([](auto &x) { x["newest"]["url"] = x["newest"]["url"].template get<std::string>() + "\r\nX: y"; }));
    assert(wrong([](auto &x) { x["newest"]["sha256"] = "abc"; }) && wrong([](auto &x) { x["newest"]["size"] = 0; }) && wrong([](auto &x) { x["newest"] = "no"; }) && wrong([](auto &x) { x = 5; }));
    assert(pages.keep("NPXS40002", fine.dump(), "1") == "broken" && pages.keep(mine, "nonsense", "1") == "broken" && pages.apps(list).empty());

    // The same version: nothing to do. A later one is an update, also when the version inside never changes.
    assert(pages.keep(mine, fine.dump(), "01.000.000") == "" && of(mine)["update"] == false && of(mine)["page"] == "some.one/App-x" && finish(mine) == "exists");
    nlohmann::json next = {{"page", "some.one/App-x"}, {"newest", file("v1.1", two)}, {"older", file("v1.0", one)}};
    assert(pages.keep(mine, next.dump(), "01.000.000") == "" && of(mine)["update"] == true && of(mine)["version"] == "v1.1" && of(mine)["back"] == false);
    put(shop.homebrew + "/" + mine + "/save.dat", "mine"), sent = two;
    assert(finish(mine) == "" && read(shop.homebrew + "/" + mine + "/eboot.bin") == "second" && read(shop.homebrew + "/" + mine + "/save.dat") == "mine" && of(mine)["update"] == false && of(mine)["back"] == true && of(mine)["name"] == "New FAKE00001");
    // Going back, and the one they left isn't offered again, also not after the daily look. The next one is.
    sent = one, shop.apps = pages.apps(list), assert(shop.go_back(mine));
    while (shop.busy()) usleep(1000);
    assert(read(shop.homebrew + "/" + mine + "/eboot.bin") == "first" && of(mine)["gone_back"] == true && of(mine)["update"] == false && pages.keep(mine, next.dump(), "01.000.000") == "" && of(mine)["gone_back"] == true && of(mine)["older"]["version"] == "v1.0");
    { Pages again(root + "/pages.json", site); assert(again.have(mine) == sha256_file(one) && again.apps(list).size() == 1 && again.apps(list)[0].older.size() == 1); Pages moved_site(root + "/pages.json", "https://else/"); assert(moved_site.apps(list).empty()); }

    // The next version is another app: nothing changes, and it isn't downloaded twice when they want it.
    next["older"] = next["newest"], next["newest"] = file("v2.0", moved_on), sent = moved_on, got = 0;
    assert(pages.keep(mine, next.dump(), "01.000.000") == "" && of(mine)["update"] == true && finish(mine) == "other" && shop.other(mine) == new_one && shop.other(new_one) == "" && read(shop.homebrew + "/" + mine + "/eboot.bin") == "first" && !fs::exists(shop.homebrew + "/" + new_one));
    assert(nlohmann::json::parse(shop.status())["ended"][mine]["other"] == new_one && pages.accept("FAKE00003", new_one, "x") == "gone" && pages.accept(mine, mine, "x") == "gone" && pages.accept(mine, new_one, new_one) == "");
    assert(of(new_one)["installed"] == false && of(mine)["page"] == "some.one/App-x" && finish(new_one) == "" && got == 1);
    assert(of(new_one)["installed"] == true && of(new_one)["update"] == false && of(new_one)["page"] == "some.one/App-x" && of(mine)["page"] == "" && read(shop.homebrew + "/" + mine + "/save.dat") == "mine" && fs::is_empty(shop.work));

    // A zip without an app, one that says it is Sony's, and a file that isn't the one GitHub described.
    for (const std::string &bad : {make(dir / "none.zip", {{"readme.txt", "x"}}), zipped("sony.zip", "NPXS40002", "x")}) {
      next["newest"] = file("v3.0", bad), sent = bad;
      assert(pages.keep(new_one, next.dump(), "1") == "" && finish(new_one) == "broken" && read(shop.homebrew + "/" + new_one + "/eboot.bin") == "another" && fs::is_empty(shop.work));
    }
    sent = one;
    assert(finish(new_one) == "changed" && (shop.forget(new_one), !nlohmann::json::parse(shop.status())["ended"].contains(new_one)) && pages.drop(new_one) == "" && of(new_one)["page"] == "" && of(new_one)["update"] == false && pages.apps(list).empty());
    // A tag without a number, or a lower one, doesn't say that there is something newer.
    for (const auto &[tag, means] : std::vector<std::pair<std::string, bool>>{{"final", false}, {"v0.9", false}, {"PS5-v2", true}, {"PS5_v1.0-beta-7", false}, {"v10.0.0-alpha-1", true}}) {
      next["newest"] = file(tag, one);
      assert(pages.keep(mine, next.dump(), "01.000.000") == "" && of(mine)["update"] == means && pages.drop(mine) == "");
    }
  }

  // Our own list: every app is usable, and everything it names exists.
  std::ifstream file("store/apps.json");
  const std::string whole((std::istreambuf_iterator<char>(file)), {});
  const List ours(whole);
  const nlohmann::json raw = nlohmann::json::parse(whole);
  auto known = [&](const nlohmann::json &ids) {
    for (const auto &one : ids)
      if (std::none_of(ours.apps.begin(), ours.apps.end(), [&](const App &app) { return app.id == one.get<std::string>(); })) return false;
    return !ids.empty();
  };
  assert(ours.number && !ours.apps.empty() && ours.apps.size() == raw["apps"].size());
  for (const App &one : ours.apps) assert(!one.inside.empty() && one.disk && !newer(one.inside, one.inside));
  for (const auto &idea : raw["ideas"]) assert(known(idea["apps"]));

  // The menu's questions.
  std::thread([] { serve(18150, [](const std::string &q) -> std::string { return q == "GET /apps" ? "{\"apps\":[]}" : q.starts_with("POST /page\n") ? std::to_string(q.size()) : ""; }); }).detach();
  auto ask = [](const std::string &text) {
    sockaddr_in to{};
    to.sin_family = AF_INET, to.sin_port = htons(18150), to.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    for (int i = 0; i < 100; ++i, usleep(10000)) {
      const int s = socket(AF_INET, SOCK_STREAM, 0);
      if (!connect(s, (sockaddr *)&to, sizeof(to))) {
        std::string all;
        char part[512];
        send(s, text.data(), text.size(), MSG_NOSIGNAL), shutdown(s, SHUT_WR);
        for (ssize_t n; (n = recv(s, part, sizeof(part), 0)) > 0;) all.append(part, n);
        close(s);
        return all;
      }
      close(s);
    }
    return std::string("no server");
  };
  assert(ask("GET /apps HTTP/1.1\r\nHost: x\r\n\r\n").find("200 OK") != std::string::npos);
  assert(ask("GET /apps HTTP/1.1\r\nHost: x\r\n\r\n").find("{\"apps\":[]}") != std::string::npos);
  assert(ask("POST /page HTTP/1.1\r\nContent-Length: 3000\r\n\r\n" + std::string(3000, 'x')).ends_with("\r\n\r\n3011") && ask("POST /page HTTP/1.1\r\ncontent-length: 30\r\n\r\nshort").find("400") != std::string::npos);
  assert(ask("POST /page HTTP/1.1\r\nContent-Length: 99999999\r\n\r\nx").find("400") != std::string::npos);
  assert(ask("GET /else HTTP/1.1\r\n\r\n").find("404") != std::string::npos);
  assert(ask("GET /apps HTTP/1.1\r\nOrigin: http://evil\r\n\r\n").find("403") != std::string::npos);
  assert(ask("nonsense").find("400") != std::string::npos && ask("").find("400") != std::string::npos);
  assert(ask(std::string(20000, 'a')).find("200") == std::string::npos);

  // Our questions to the mounter: a yes, an app it doesn't know, a no with a reason, and no mounter.
  assert(ask_mounter("uninstall", id, 18152) == "off");
  const int no = listen_here(18151);
  for (auto &[answer, means] : std::vector<std::pair<std::string, std::string>>{{"200 OK\r\n\r\n{}", ""}, {"404 Not Found\r\n\r\n{}", "missing"},
       {"409 Conflict\r\n\r\n{\"error\":\"Busy\",\"error_reason\":\"game_active\"}", "game_active"}, {"500 No\r\n\r\n{\"error\":\"Input/output error\",\"error_reason\":\"\"}", "Input/output error"},
       {"500 No\r\n\r\nnonsense", "error 500"}, {"", "off"}}) {
    std::string got;
    std::thread mounter([&] {
      const int client = accept(no, nullptr, nullptr);
      char part[2048];
      while (got.find('}') == got.npos) got.append(part, (size_t)recv(client, part, sizeof(part), 0));
      const std::string all = "HTTP/1.1 " + answer;
      if (!answer.empty()) send(client, all.data(), all.size(), MSG_NOSIGNAL);
      close(client);
    });
    assert(ask_mounter("uninstall", id, 18151) == means);
    mounter.join();
    assert(got.starts_with("POST /api/v1/games/uninstall HTTP/1.1\r\n") && got.ends_with("\r\n\r\n{\"title_id\":\"PPSA00001\"}"));
  }

  // Payloads, and homebrew on a USB drive.
  {
    const fs::path top = dir / "payloads", usb = top / "usb0", slot = top / "pldmgr/payloads/repo/nanodns@e8";
    const std::string elf = std::string("\x7f" "ELF\x02\x01\x01", 7) + std::string(9, '\0') + std::string("\x03\0\x3e\0", 4) + "program", ps2 = std::string("\x7f" "ELF\x01", 5) + std::string(40, '\0');
    const auto put = [](const fs::path &path, const std::string &text) { fs::create_directories(path.parent_path()), std::ofstream(path, std::ios::binary) << text; };
    std::mutex guard;
    std::vector<Payloads::Program> now = {{1, 1, "payload.elf", "", ""}, {5, 5, "shadowmountplus.elf", "", ""}, {6, 6, "Tool.elf", "", "PPSA00009"}};
    std::vector<std::string> ended;
    bool stubborn = false;

    assert(plain_name("nanoDNS_0.4a.elf") == "nanodns" && plain_name("ps5upload_v14.0.18.elf") == "ps5upload" && plain_name("kstuff-14xx.elf") == "kstuff" && plain_name("ps5-fg-ng-1.0.0.elf") == "ps5fgng");
    assert(clashes(plain_name("nexHEN-PS5.elf")) == "menu" && clashes(plain_name("ps5pp-step4.elf")) == "own" && clashes("nanodns").empty() && clashes(plain_name("eymenhuda-elninoautoloader")) == "loader");

    put(slot / "nanoDNS_0.4a.elf", elf), put(slot / "meta.json", R"({"name":"nanoDNS","version":"0.4a"})");
    put(top / "pldmgr/autoload.txt", "repo/nanodns@e8\nlocal/other\n"), put(top / "pldmgr/payloads/local/kstuff/kstuff-14xx.elf", elf), put(top / "pldmgr/payloads/local/broken/a.elf", "no program");
    put(usb / "Tool v2.ELF", elf), put(usb / "in/payload.elf", elf + "2"), put(usb / "in/deep/no.elf", elf), put(usb / "game.elf", ps2), put(usb / "PPSA00007/eboot.bin", ""), put(usb / "PPSA00007/part.elf", elf), put(usb / ".hidden.elf", elf);

    Payloads all;
    all.own = top / "own", all.manager = top / "pldmgr", all.icons = top / "icons", all.patience = 2;
    all.drives = [&] { return std::vector<std::string>{usb}; };
    all.programs = [&] { std::lock_guard<std::mutex> hold(guard); return now; };
    all.spawn = [&](const std::string &name, std::vector<uint8_t> &data) {
      std::lock_guard<std::mutex> hold(guard);
      assert(data.size() >= elf.size());
      now.push_back({40, 400, name.starts_with("payload") ? "payload.elf" : "something", "", ""});
      return 40;
    };
    all.end = [&](int pid, bool hard) {
      std::lock_guard<std::mutex> hold(guard);
      ended.push_back(std::to_string(pid) + (hard ? " hard" : ""));
      if (hard ? !stubborn : pid != 40)
        std::erase_if(now, [&](const auto &one) { return one.pid == pid; });
    };
    const auto one = [&](const std::string &name) {
      for (const nlohmann::json now_all = all.list(); const auto &payload : now_all["payloads"])
        if (payload["name"] == name)
          return payload;
      return nlohmann::json();
    };
    const auto wait = [&] { while (all.list()["starting"] != "") usleep(10000); };
    const std::string nano = slot / "nanoDNS_0.4a.elf", tool = usb / "Tool v2.ELF", other = usb / "in/payload.elf";

    assert(all.list()["payloads"].size() == 4 && one("nanoDNS")["version"] == "0.4a" && one("nanoDNS")["running"] == false && one("kstuff-14xx")["why"] == "kstuff" && one("payload")["where"] == "usb");
    assert(one("payload")["running"] == false && one("Tool v2")["running"] == false); // what a loader calls everything, and a real app with that name
    assert(all.start(top / "pldmgr/payloads/local/kstuff/kstuff-14xx.elf") == "kstuff" && all.start("/etc/passwd") == "gone" && all.stop("/etc/passwd") == "gone" && all.remove(tool) == "gone" && all.add(nano) == "gone");

    assert(all.start(other).empty() && all.start(tool) == "busy");
    wait();
    assert(one("payload")["running"] == true && one("Tool v2")["running"] == false && all.start(other).empty());
    assert(all.stop(other).empty() && one("payload")["running"] == false && ended == (std::vector<std::string>{"40", "40 hard"})); // asked first, then made to
    stubborn = true;
    assert(all.start(other).empty()), wait();
    assert(all.stop(other) == "stuck" && one("payload")["running"] == true);
    now.back().born = 900; // another program got its number
    assert(one("payload")["running"] == false);
    now.push_back({50, 50, "nanodns.elf", "", ""}); // Payload Manager started it
    assert(one("nanoDNS")["running"] == true && all.stop(nano).empty() && one("nanoDNS")["running"] == false);
    all.spawn = [](const std::string &, std::vector<uint8_t> &) { return -1; };
    assert(all.start(tool).empty()), wait();
    assert(all.list()["failed"] == tool);

    Installer store;
    store.work = top / "work", store.homebrew = top / "homebrew", store.tiles = top / "tiles", store.tile_seconds = 0;
    store.mounter = [](const std::string &, const std::string &) { return std::string(); };
    store.clean();
    const std::string param = R"({"titleId":"PPSA00001","contentVersion":"01.000.000","localizedParameters":{"defaultLanguage":"en-US","en-US":{"titleName":"A Radio"}}})";
    make(usb / "radio.zip", {{"radio/eboot.bin", "one"}, {"radio/sce_sys/param.json", param}, {"radio/sce_sys/icon0.png", "picture"}, {"readme", "x"}});
    make(usb / "photos.zip", {{"a.jpg", "x"}}), put(usb / "torn.zip", "PK nothing");
    const auto found = [&](const std::string &name) {
      for (const nlohmann::json files = all.usb(store); const auto &file : files)
        if (file["name"] == name)
          return file;
      return nlohmann::json();
    };
    assert(all.usb(store).size() == 3 && found("A Radio")["id"] == "PPSA00001" && found("A Radio")["installed"] == false && found("Tool v2")["kind"] == "payload");
    assert(read_file(found("A Radio")["icon"].get<std::string>().substr(7), 100) == "picture");
    const auto install = [&] { assert(all.install(store, usb / "radio.zip")); while (store.busy()) usleep(1000); return nlohmann::json::parse(store.status())["ended"]["PPSA00001"]["why"].get<std::string>(); };
    assert(!all.install(store, usb / "photos.zip") && install() == "no_tile" && fs::exists(top / "homebrew/PPSA00001/eboot.bin") && fs::exists(usb / "radio.zip") && !fs::exists(top / "homebrew/PPSA00001/readme"));
    assert(found("A Radio")["installed"] == true && install() == "exists");
    std::string next = param;
    next.replace(next.find("01.0"), 2, "02"), fs::remove(usb / "radio.zip");
    make(usb / "radio.zip", {{"PPSA00001/eboot.bin", "two"}, {"PPSA00001/sce_sys/param.json", next}, {"old/eboot.bin", "x"}, {"old/sce_sys/param.json", param}});
    assert(found("A Radio")["update"] == true && found("A Radio")["installed"] == false && install().empty() && read_file(top / "homebrew/PPSA00001/eboot.bin", 10) == "two");

    assert(all.add(tool).empty() && read_file(top / "own/Tool v2.ELF", 100) == elf && found("Tool v2")["installed"] == true && one("Tool v2")["where"] == "ps5" && all.list()["payloads"].size() == 4);
    assert(all.wipe(tool).empty() && !fs::exists(tool) && all.wipe(usb / "radio.zip").empty() && all.wipe(nano) == "gone" && all.wipe(usb / "photos.zip") == "gone" && fs::exists(nano));
    assert(all.remove(top / "own/Tool v2.ELF").empty() && all.remove(nano).empty() && !fs::exists(slot) && read_file(top / "pldmgr/autoload.txt", 100) == "local/other\n" && all.list()["payloads"].size() == 2);
  }

  fs::remove_all(dir);
  puts("store ok");
}
