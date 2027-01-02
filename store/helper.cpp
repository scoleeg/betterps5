// The store's helper: a small program of its own that downloads and installs, so a mistake here
// can't take the home menu down. The menu asks it over 127.0.0.1.
// SPDX-License-Identifier: GPL-3.0-or-later
#include "feedback.h"
#include "fetch.h"
#include "key.h"
#include "mounter.h"
#include "pages.h"
#include "payloads.h"
#include "serve.h"
#include "update.h"

#include "elfldr.h"
#include "payload.h"
#include "process.h"

#include <fcntl.h>
#include <poll.h>
#include <signal.h>
#include <sys/ioctl.h>
#include <sys/mount.h>
#include <sys/wait.h>

// The list we had when this was built. The online one takes over when it is newer.
extern "C" const char _binary_apps_json_start[], _binary_apps_json_end[];

extern "C" int sceSystemServicePowerTick(void); // starts the count to rest mode over

// By address, not by name: on many PS5s the names of outside servers are blocked. Google and Cloudflare.
static int64_t internet_time() {
  for (const char *server : {"216.239.35.0", "162.159.200.1"}) {
    const int line = socket(AF_INET, SOCK_DGRAM, 0);
    sockaddr_in address{};
    uint8_t packet[48] = {0x1b};
    pollfd answer{line, POLLIN, 0};
    int64_t time = 0;

    address.sin_family = AF_INET;
    address.sin_port = htons(123);
    inet_pton(AF_INET, server, &address.sin_addr);

    if (line >= 0 && !connect(line, (sockaddr *)&address, sizeof(address)) && send(line, packet, sizeof(packet), 0) == (ssize_t)sizeof(packet) &&
        poll(&answer, 1, 3000) == 1)
      if (const ssize_t size = recv(line, packet, sizeof(packet), 0); size > 0)
        time = server_time(packet, (size_t)size);
    if (line >= 0)
      close(line);
    if (time)
      return time;
  }

  return 0;
}

// The temperature the fan aims for, 0 when it can't be read. With `target` it sets that first.
// How to ask comes from fan_target and ShadowMount+ by drakmor.
static int fan_target(int target = 0) {
  constexpr unsigned long READ = 0xC01C8F08UL, WRITE = 0xC01C8F07UL;
  uint8_t now[28]{};
  const int fan = open("/dev/icc_fan", O_RDWR | O_DIRECT);

  if (fan < 0)
    return 0;

  bool fine = !ioctl(fan, READ, now);

  if (fine && target) {
    now[5] = (uint8_t)target;
    fine = !ioctl(fan, WRITE, now);

    // It takes a moment.
    for (int i = 0; fine && i < 10 && !(!ioctl(fan, READ, now) && now[5] == target); ++i)
      usleep(50000);
  }

  close(fan);
  return fine && now[5] >= 45 && now[5] <= 95 ? now[5] : 0;
}

// The USB drives that are connected.
static std::vector<std::string> usb_drives(bool writable) {
  std::vector<std::string> all;

  for (int i = 0; i < 8; ++i) {
    const std::string drive = "/mnt/usb" + std::to_string(i);
    struct statfs mounted{};

    // The small extra parts some drives have are no place for files.
    if (!statfs(drive.c_str(), &mounted) && drive == mounted.f_mntonname && !(writable && (mounted.f_flags & MNT_RDONLY)) &&
        (uint64_t)mounted.f_blocks * mounted.f_bsize > 500'000'000)
      all.push_back(drive);
  }

  return all;
}

// The first one, "" when there is none.
static std::string usb_drive() {
  const std::vector<std::string> all = usb_drives(true);
  return all.empty() ? "" : all[0];
}

// What a page about this PS5 needs. Nothing that tells whose it is.
static std::string about(const std::string &firmware, int64_t list) {
  char model[1024]{};
  int heat = 0;

  sceKernelGetHwModelName(model);
  sceKernelGetCpuTemperature(&heat);
  return nlohmann::json{{"version", VERSION}, {"firmware", firmware}, {"model", std::string(model, strnlen(model, 40))}, {"heat", heat}, {"list", list}}.dump();
}

int main() {
  static Installer store;
  static const std::string built_in(_binary_apps_json_start, _binary_apps_json_end), saved = HEN_DIRECTORY "list.signed";
  static List list("");

  signal(SIGPIPE, SIG_IGN);
  umask(0); // apps need every right on their files
  elfldr_raise_privileges(getpid());
  sceKernelSetProcessName(NAME " Store"); // also names its log, store.txt
  mkdir(HEN_DIRECTORY, 0777);
  hen_tmp_prepare();

  if (lock_file(SYS_TMP "store.lock") < 0)
    return 0;

  const uint32_t firmware = kernel_get_fw_version() >> 16;
  static char number[8];
  snprintf(number, sizeof(number), "%x.%02x", firmware >> 8, firmware & 0xff);
  static Feedback feedback(HEN_DIRECTORY "feedback.json", number);

  // DATA_DIR is /user/data. /data shows the same files but counts as another drive, so a move
  // between the two names fails.
  store.work = HEN_DIRECTORY "store";
  store.homebrew = DATA_DIR "homebrew";
  store.tiles = "/user/app";
  store.fetch = [](const std::string &url, const std::string &path, const std::string &sum, const Installer::Progress &progress) {
    return http::fetch(url, path, sum, progress);
  };
  store.mounter = [](const std::string &what, const std::string &id) {
    const std::string why = ask_mounter(what, id);

    if (!why.empty())
      hen_log(INFO, "[Store] The mounter on %s %s: %s", what.c_str(), id.c_str(), why.c_str());

    return why;
  };
  store.running = [](const std::string &id) {
    for (const process_info &one : proc_list())
      if (one.tid == id)
        return true;

    return false;
  };
  store.log = [](const std::string &text) { hen_log(INFO, "[Store] %s", text.c_str()); };
  static Pages pages(HEN_DIRECTORY "pages.json", PAGES_URL);
  store.left = [](const App &app) { return app.page ? pages.left(app) : feedback.left(app.id, app.inside); };
  store.have = [](const std::string &id) { return pages.have(id); };
  store.landed = [](const App &app, const std::string &kind) { pages.landed(app, kind); };
  store.clean();
  list = newest(built_in, saved, LIST_KEY);
  // Only the thread that answers the menu touches store.apps.
  const auto fill = [] {
    store.apps = list.apps;
    for (const App &one : pages.apps(list))
      store.apps.push_back(one);
  };

  fill();
  hen_log(INFO, "[Store] The helper is running, list %d with %d apps", (int)list.number, (int)list.apps.size());

  // Only saves the file. This thread never touches the list in use, so nothing has to be locked.
  if (*LIST_URL)
    std::thread([] {
      for (;;) {
        const std::string why = get_list([](const std::string &path) {
          return http::fetch(LIST_URL, path, "", [](uint64_t now, uint64_t) { return now <= LIST_MAX; }, 1);
        }, built_in, saved, LIST_KEY);

        hen_log(why.empty() ? INFO : ERROR, "[Store] Looked for a new list: %s", why.empty() ? "fine" : why.c_str());
        sleep(why.empty() ? 3600 : 600);
      }
    }).detach();

  // Notes which apps of ours are used. `ours` is the only part of the list this thread needs, as a copy.
  static std::mutex lock;
  static std::set<std::string> ours;
  const auto note = [] {
    std::lock_guard<std::mutex> guard(lock);
    ours.clear();
    for (const App &app : list.apps)
      ours.insert(app.id);
  };

  note();
  if (ASK) std::thread([] {
    for (;; sleep(60)) {
      Feedback::Versions open;

      for (const process_info &one : proc_list()) {
        std::lock_guard<std::mutex> guard(lock);

        if (!one.tid.empty() && ours.count(one.tid))
          open[one.tid] = "";
      }

      for (auto app = open.begin(); app != open.end();)
        if ((app->second = store.version({app->first, "", "", "", ""})).empty())
          app = open.erase(app); // a copy on a USB drive isn't from our store
        else
          ++app;

      feedback.minute(open);
    }
  }).detach();

  static Care care(HEN_DIRECTORY "settings.json", HEN_DIRECTORY "fps"); // the second one is FPS_FILE in the menu
  care.busy = [] { return store.busy() || mounter_installs(); };
  care.stay_awake = [] {
    static int last = 1;

    if (const int now = sceSystemServicePowerTick(); now != last)
      hen_log(now ? ERROR : INFO, "[Store] Keeping the PS5 awake: 0x%08x", last = now);
  };
  care.internet_time = internet_time;
  care.now = [] { return (int64_t)time(nullptr); };
  care.set_time = [](int64_t right) {
    const timeval value{(time_t)right, 0};
    return !settimeofday(&value, nullptr) && std::llabs(time(nullptr) - right) < 5;
  };
  care.fan = [] { return fan_target(); };
  care.set_fan = [](int target) { return fan_target(target) == target; };
  care.log = store.log;
  std::thread([] {
    for (;; sleep(30))
      care.round();
  }).detach();

  static Updater update;
  static std::atomic<int> wanted{0}; // 1: look, 2: download
  update.root = HEN_DIRECTORY "update";
  update.own = VERSION;
  update.firmware = number;
  update.url = UPDATE_URL;
  update.key = LIST_KEY;
  update.fetch = [](const std::string &url, const std::string &path, const std::string &sum, const Installer::Progress &progress) {
    return http::fetch(url, path, sum, progress, 1);
  };
  update.playing = [] { return is_app_running(); };
  update.log = store.log;
  update.start();

  // Now, once a day, and when someone asks.
  if (*UPDATE_URL)
    std::thread([] {
      for (int64_t last = 0, wait = 0;; sleep(1)) {
        const int what = wanted.exchange(0);

        if (what == 2)
          update.get();
        else if (what == 1 || (due(time(nullptr), last, wait) && !update.is("ready")))
          wait = update.look() ? 86400 : 600, last = time(nullptr); // right after rest mode there is no internet yet
      }
    }).detach();

  static Payloads payloads;
  payloads.own = HEN_DIRECTORY "payloads";
  payloads.manager = DATA_DIR "pldmgr";
  payloads.icons = HEN_DIRECTORY "usb";
  remove_all(payloads.icons);
  payloads.drives = [] { return usb_drives(false); };
  // The ones we started stay in the list of programs until we ask how they ended. Never ask for all at once:
  // that would take away an answer spawn_payload is waiting for.
  static std::mutex children_lock;
  static std::set<int> children;
  payloads.programs = [] {
    std::vector<Payloads::Program> all;

    {
      std::lock_guard<std::mutex> guard(children_lock);
      std::erase_if(children, [](int pid) { return waitpid(pid, nullptr, WNOHANG) != 0; });
    }

    for (const process_info &one : proc_list())
      all.push_back({one.process_id, one.born_microseconds, one.name, one.thread_name, one.tid});
    return all;
  };
  payloads.spawn = [](const std::string &name, std::vector<uint8_t> &data) {
    const int pid = (int)spawn_payload(name.c_str(), data.data(), data.size());

    if (pid > 0) {
      std::lock_guard<std::mutex> guard(children_lock);
      children.insert(pid);
    }

    return pid;
  };
  payloads.end = [](int pid, bool hard) { kill(pid, hard ? SIGKILL : SIGTERM); };
  payloads.log = store.log;

  serve(10150, [&note, &fill](const std::string &question) -> std::string {
    const auto app = [&](const std::string &start) {
      return question.starts_with(start) ? question.substr(start.size()) : "";
    };

    // The store was opened: the only moment the list may change, no page is made of it yet.
    if (question == "GET /open") {
      list = newest(built_in, saved, LIST_KEY);
      fill();
      note();

      Feedback::Versions used;

      for (const App &one : list.apps)
        if (const std::string now = store.version(one); !now.empty() && !store.outdated(one))
          used[one.id] = now;

      return list.answer(store, pages.others(store, list), ASK ? feedback.question(used, time(nullptr)) : "");
    }

    if (question == "GET /settings")
      return care.status();
    for (const char *what : {"cool", "fps", "low", "heat", "memory", "speed"})
      for (const bool on : {true, false})
        if (question == std::string("POST /") + what + (on ? "?on" : "?off"))
          return care.turn(what, on), care.status();

    if (question == "GET /payloads")
      return payloads.list().dump(-1, ' ', false, nlohmann::json::error_handler_t::replace);
    if (question == "GET /usb")
      return nlohmann::json{{"found", payloads.usb(store)}}.dump(-1, ' ', false, nlohmann::json::error_handler_t::replace);
    for (const auto &[what, act] : std::initializer_list<std::pair<const char *, std::string (*)(const std::string &)>>{
             {"payload/start", [](const std::string &path) { return payloads.start(path); }}, {"payload/stop", [](const std::string &path) { return payloads.stop(path); }},
             {"payload/remove", [](const std::string &path) { return payloads.remove(path); }}, {"payload/add", [](const std::string &path) { return payloads.add(path); }},
             {"usb/install", [](const std::string &path) { return std::string(payloads.install(store, path) ? "" : "gone"); }},
             {"usb/wipe", [](const std::string &path) { return payloads.wipe(path); }}})
      if (const std::string rest = app(std::string("POST /") + what + "\n"); !rest.empty())
        return said(act(text_of(nlohmann::json::parse(rest, nullptr, false), "path")));

    if (question == "GET /about")
      return about(number, (int64_t)list.number);
    if (question == "POST /backup")
      return back_up(usb_drive(), TABS_FILE, care);
    if (question == "POST /restore")
      return restore(usb_drive(), care);
    if (question == "POST /logs")
      return save_logs(usb_drive(), {HEN_DIRECTORY "logs", DATA_DIR "shadowmount/debug.log"});

    if (question == "GET /update")
      return update.status();
    if (question == "POST /update?asked")
      return update.asked(), update.status();
    if (question == "POST /update?again")
      return update.again(), update.status();
    if (question == "POST /update?look" && !update.is("downloading"))
      return *UPDATE_URL ? (update.set("looking"), wanted = 1) : (update.set("failed", "test"), 0), update.status();
    if (*UPDATE_URL && question == "POST /update?get" && (update.is("offer") || update.is("failed")))
      return update.set("downloading"), wanted = 2, update.status();
    if (question == "POST /update?load")
      return said(is_app_running() ? "open" : store.busy() || mounter_installs() ? "busy" : !update.is("ready") ? "gone" : write_file(LOAD_FILE, "") ? "" : "full");

    // BetterPS5's starter does it: it watches the menu and must know that this is no crash.
    if (question == "POST /restart?menu")
      return said(is_app_running() ? "open" : write_file(RESTART_FILE, "") ? "" : "full");

    // And it starts this program again when it is gone.
    if (question == "POST /restart?store") {
      std::thread([] { sleep(1), hen_log(INFO, "[Store] Asked to start again"), _exit(0); }).detach();
      return said("");
    }

    if (question == "GET /apps")
      return list.answer(store, pages.others(store, list));

    // The GitHub page of an app that isn't on our list: save it, forget it, or take the other app that was in its download.
    if (const std::string rest = app("POST /page?id="); rest.size() > 10 && rest[9] == '\n') {
      const App one{rest.substr(0, 9), "", "", "", ""};
      const std::string why = store.ours(one) ? pages.keep(one.id, rest.substr(10), store.version(one)) : "gone";

      if (why.empty())
        store.forget(one.id);
      return fill(), said(why);
    }
    if (const std::string id = app("POST /nopage?id="); !id.empty()) {
      const std::string why = pages.drop(id);

      if (why.empty())
        store.forget(id);
      return fill(), said(why);
    }
    if (const std::string id = app("POST /accept?id="); !id.empty()) {
      const std::string other = store.other(id);
      const bool known = std::any_of(list.apps.begin(), list.apps.end(), [&](const App &one) { return one.id == other; });
      const std::string why = known ? "listed" : pages.accept(id, other, other);

      fill();
      return said(!why.empty() ? why : store.install(other) ? "" : "gone");
    }
    if (question == "GET /status")
      return store.status();
    if (const std::string id = app("POST /stop?id="); !id.empty())
      return store.stop(id), store.status();

    for (const App &one : store.apps)
      if (one.page && question == "POST /back?id=" + one.id && store.go_back(one.id))
        return store.status();

    for (const App &one : list.apps) {
      const bool works = question == "POST /works?id=" + one.id, fails = question == "POST /fails?id=" + one.id;
      const bool back = question == "POST /back?id=" + one.id && store.can_go_back(one);

      if (!works && !fails && !back)
        continue;
      if (const std::string now = store.version(one); !now.empty())
        feedback.answer(one.id, now, works);
      if (back)
        feedback.leave(one.id, one.inside), store.go_back(one.id);

      return store.status();
    }

    if (store.install(app("POST /install?id=")) || store.remove(app("POST /remove?id=")))
      return store.status();

    return "";
  });
}
