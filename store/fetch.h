// Downloads one file with the PS5's own network library.
// Based on nexHEN's http.cpp, Copyright (C) 2025 etaHEN / LightningMods, (C) 2026 ItsJokerZz.
// SPDX-License-Identifier: GPL-3.0-or-later
//
// It does NOT check who the server is: the PS5's own certificate check fails for programs like
// ours. So never use a downloaded file before it matches a checksum or signature we already had.
#pragma once
#include "errors.h"
#include "globals.h"
#include "log.h"
#include "parts.h"
#include "payload.h"
#include "sdk_defs.h"
#include "system.h"
#include "system_includes.h"

#include <atomic>
#include <functional>
#include <mutex>
#include <string>
#include <thread>
#include <vector>

#include <fcntl.h>
#include <netinet/in.h>
#include <sys/stat.h>
#include <sys/socket.h>

namespace http {

// done, total (0 when the server doesn't say). Return false to stop.
using Progress = std::function<bool(uint64_t, uint64_t)>;

struct Api {
  int context = -1;
  sceNetInitFn net_init;
  sceNetPoolCreateFn net_pool;
  sceSslInitFn ssl_init;
  sceHttpInitFn http_init;
  sceHttpCreateTemplateFn new_template;
  sceHttpDeleteTemplateFn end_template;
  sceHttpCreateConnectionWithURLFn new_connection;
  sceHttpDeleteConnectionFn end_connection;
  sceHttpCreateRequestWithURLFn new_request;
  sceHttpDeleteRequestFn end_request;
  sceHttpSendRequestFn send;
  sceHttpGetStatusCodeFn status;
  sceHttpReadDataFn read;
  sceHttpGetResponseContentLengthFn length;
  sceHttpGetAllResponseHeadersFn headers;
  sceHttpParseResponseHeaderFn header;
  sceHttpSetAutoRedirectFn redirects;
  sceHttpsSetSslCallbackFn on_certificate;
  sceHttpSetResponseHeaderMaxSizeFn header_max;
  sceHttpSetResolveTimeOutFn resolve_timeout;
  sceHttpSetConnectTimeOutFn connect_timeout;
  sceHttpSetSendTimeOutFn send_timeout;
  sceHttpSetRecvTimeOutFn read_timeout;
  int (*add_header)(int, const char *, const char *, uint32_t);
};

inline int accept_certificate() { return 0; }

inline bool start(Api &api) {
  static constexpr struct {
    uint32_t id;
    const char *name;
  } modules[] = {{0x8000001c, "libSceNet.sprx"},
                 {0x8000000b, "libSceSsl.sprx"},
                 {0x8000000a, "libSceHttp.sprx"}};
  int handles[3];

  for (int i = 0; i < 3; ++i) {
    uint32_t handle = 0;
    const int loaded = sceSysmoduleLoadModuleInternal(modules[i].id);

    if (kernel_dynlib_handle(getpid(), modules[i].name, &handle)) {
      hen_log(ERROR, "[Store] %s is missing (%s)", modules[i].name,
              sce_error(loaded).c_str());
      return false;
    }

    handles[i] = (int)handle;
  }

  const auto [net, ssl, web] = handles;
  const auto get = [](int handle, const char *name, auto &function) {
    return resolve_sdk_function(handle, name, function, "Store");
  };

  if (!get(net, "sceNetInit", api.net_init) ||
      !get(net, "sceNetPoolCreate", api.net_pool) ||
      !get(ssl, "sceSslInit", api.ssl_init) ||
      !get(web, "sceHttpInit", api.http_init) ||
      !get(web, "sceHttpCreateTemplate", api.new_template) ||
      !get(web, "sceHttpDeleteTemplate", api.end_template) ||
      !get(web, "sceHttpCreateConnectionWithURL", api.new_connection) ||
      !get(web, "sceHttpDeleteConnection", api.end_connection) ||
      !get(web, "sceHttpCreateRequestWithURL", api.new_request) ||
      !get(web, "sceHttpDeleteRequest", api.end_request) ||
      !get(web, "sceHttpSendRequest", api.send) ||
      !get(web, "sceHttpGetStatusCode", api.status) ||
      !get(web, "sceHttpReadData", api.read) ||
      !get(web, "sceHttpGetResponseContentLength", api.length) ||
      !get(web, "sceHttpGetAllResponseHeaders", api.headers) ||
      !get(web, "sceHttpParseResponseHeader", api.header) ||
      !get(web, "sceHttpSetAutoRedirect", api.redirects) ||
      !get(web, "sceHttpsSetSslCallback", api.on_certificate) ||
      !get(web, "sceHttpSetResponseHeaderMaxSize", api.header_max) ||
      !get(web, "sceHttpSetResolveTimeOut", api.resolve_timeout) ||
      !get(web, "sceHttpSetConnectTimeOut", api.connect_timeout) ||
      !get(web, "sceHttpSetSendTimeOut", api.send_timeout) ||
      !get(web, "sceHttpSetRecvTimeOut", api.read_timeout) ||
      !get(web, "sceHttpAddRequestHeader", api.add_header))
    return false;

  api.net_init(); // fails when it is already on, which is fine

  // With a quarter of this memory the PS5 refuses some of our 8 connections.
  const int pool = api.net_pool("store", 512 * 1024, 0);
  const int tls = pool < 0 ? pool : api.ssl_init(2048 * 1024);

  api.context = tls < 0 ? tls : api.http_init(pool, tls, 2048 * 1024);

  if (api.context < 0)
    hen_log(ERROR, "[Store] The network did not start (%s)",
            sce_error(api.context).c_str());

  return api.context >= 0;
}

// The PS5 takes in only 66 KB at a time by default. From GitHub, 47 ms away, that gave 2.3 MB/s;
// 512 KB is the most it allows and gave 9. The library doesn't tell us its sockets, so this looks
// for them: in this program only downloads talk to port 443.
inline void widen_sockets() {
  const int size = 512 * 1024;

  for (int one = 3; one < 256; ++one) {
    sockaddr_in to{};
    socklen_t length = sizeof(to);

    if (!getpeername(one, (sockaddr *)&to, &length) && to.sin_port == htons(443))
      setsockopt(one, SOL_SOCKET, SO_RCVBUF, &size, sizeof(size));
  }
}

constexpr int CONNECTIONS = 8;          // a quarter less time than 4; 12 gave hardly more
constexpr size_t PIECE = 1024 * 1024;   // saving 64 KB at a time is 7 times slower
constexpr int TRIES = 10;               // in a row without a single byte, 3 seconds apart
constexpr uint32_t PATIENCE = 20000000; // of silence, then the connection counts as dropped

// One file that several connections fill together, each its own part.
struct Download {
  const Api &api;
  int file;
  const Progress &progress;
  Parts parts;
  const std::string notes, sum; // where to keep how far it is, and of which file. Can be empty
  std::mutex mutex;
  uint64_t done = parts.done();
  time_t noted = 0;
  std::atomic<bool> stop = false;   // the user stopped, or one part gave up
  std::atomic<bool> only_whole = false; // the server doesn't send parts
  std::atomic<bool> answered = false;   // the server did start sending the file
  bool stopped = false;             // the user stopped
  bool full = false;                // the disk didn't take it

  void tell(size_t size) {
    const std::lock_guard lock(mutex);

    done += size;

    if (progress && !stop && !progress(done, parts.total))
      stop = stopped = true;
  }

  void note() {
    if (!notes.empty() && parts.total)
      parts.save(notes, sum);
  }

  // Everything that arrived goes to the disk before `at` moves on.
  bool save(int part, const std::vector<char> &data, size_t size) {
    for (size_t saved = 0; saved < size;) {
      const ssize_t count = pwrite(file, data.data() + saved, size - saved, (off_t)(parts.at[(size_t)part] + saved));

      if (count <= 0) {
        hen_log(ERROR, "[Store] Could not save the download: %s", sce_error(errno).c_str());
        stop = full = true;
        return false;
      }

      saved += (size_t)count;
    }

    const std::lock_guard lock(mutex);

    parts.at[(size_t)part] += size;

    if (const time_t now = time(nullptr); now >= noted + 5) { // for when the PS5 goes off
      note();
      noted = now;
    }

    return true;
  }
};

// Gets what `part` still needs, and says if that worked. As long as nobody knows the size, it asks
// for the whole file and stops where the next part begins. `begun` is called when the file starts
// to come. `next` gets the new address when the server sends us somewhere else.
inline bool request(Download &down, const std::string &url, int part, const std::function<void()> &begun,
                    std::string &next) {
  const Api &api = down.api;
  const Parts &parts = down.parts;
  const size_t mine = (size_t)part;
  const bool ranged = parts.total;
  int connection = -1, sent = -1, status = 0, result;
  const int setup = result =
      api.new_template(api.context, "homebrew-store", SCE_HTTP_VERSION_1_1, 1);

  if (result >= 0) {
    api.redirects(setup, 0);
    api.header_max(setup, SCE_HTTP_HEADER_MAX); // GitHub's are longer than the default
    api.on_certificate(setup, reinterpret_cast<void *>(&accept_certificate),
                       nullptr);
    result = connection = api.new_connection(setup, url.c_str(), 0);
  }

  if (result >= 0)
    result = sent = api.new_request(connection, SCE_HTTP_METHOD_GET, url.c_str(), 0);

  if (result >= 0) {
    api.resolve_timeout(sent, SCE_HTTP_TIMEOUT_RESOLVE);
    api.connect_timeout(sent, PATIENCE);
    api.send_timeout(sent, PATIENCE);
    api.read_timeout(sent, PATIENCE);

    if (ranged)
      result = api.add_header(sent, "Range",
                              ("bytes=" + std::to_string(parts.at[mine]) + "-" + std::to_string(parts.end(mine) - 1)).c_str(), 0);
  }

  if (result >= 0)
    result = api.send(sent, nullptr, 0);
  if (result >= 0)
    result = api.status(sent, &status);

  bool complete = false;

  if (result >= 0 && status >= 300 && status < 400) {
    char *headers = nullptr;
    const char *value = nullptr;
    size_t size = 0, length = 0;

    if (api.headers(sent, &headers, &size) >= 0 && headers &&
        api.header(headers, size, "Location", &value, &length) >= 0 && value)
      next.assign(value, strnlen(value, length));
  } else if (result >= 0 && ranged && status == 200) {
    down.only_whole = down.stop = true;
  } else if (result >= 0 && status == (ranged ? 206 : 200)) {
    std::vector<char> buffer(PIECE);
    size_t held = 0;
    uint64_t total = 0;
    int unknown = -1;

    if (!ranged) {
      if (api.length(sent, &unknown, &total) < 0 || unknown)
        total = 0;
      if (!total && parts.at.size() > 1)
        down.only_whole = down.stop = true; // can't be shared out
      if (total)
        down.parts.begin(total);
    }

    down.answered = true;

    if (begun && !down.stop)
      begun();

    widen_sockets();

    // Without a size the file ends when the server says so.
    const uint64_t end = parts.total ? parts.end(mine) : UINT64_MAX;

    while (!down.stop && parts.at[mine] + held < end) {
      const size_t room = std::min<size_t>(buffer.size() - held, 0x10000);

      result = api.read(sent, buffer.data() + held, (size_t)std::min<uint64_t>(room, end - parts.at[mine] - held));

      if (result <= 0)
        break;

      held += (size_t)result;
      down.tell((size_t)result);

      if (held == buffer.size()) {
        if (!down.save(part, buffer, held))
          break;

        held = 0;
      }
    }

    // Also when the connection dropped: the next try goes on behind it.
    if (held < buffer.size() && down.save(part, buffer, held))
      complete = parts.total ? parts.finished(mine) : result == 0 && parts.at[mine] > 0;
  }

  if (sent >= 0)
    api.end_request(sent);
  if (connection >= 0)
    api.end_connection(connection);
  if (setup >= 0)
    api.end_template(setup);

  if (!complete && next.empty() && !down.stop)
    hen_log(WARN, "[Store] Download broke off: part %d of %d, status %d, %s, at %llu of %llu bytes", part + 1,
            (int)parts.at.size(), status, sce_error(result).c_str(), (unsigned long long)parts.at[mine],
            (unsigned long long)parts.total);

  return complete;
}

// Gets one part whole: follows the server to other addresses, and goes on when the connection drops.
// `begun` gets the address the file comes from.
inline bool get_part(Download &down, const std::string &url, std::string from, int part,
                     const std::function<void(const std::string &)> &begun) {
  int hops = 0, tries = 0;

  while (!down.stop) {
    const uint64_t before = down.parts.at[(size_t)part];
    std::string next;

    if (!from.starts_with("https://")) {
      hen_log(ERROR, "[Store] Not a https address");
      break;
    }
    if (request(down, from, part, [&] { if (begun) begun(from); }, next))
      return true;

    if (!next.empty()) {
      if (++hops > SCE_HTTP_MAX_REDIRECTS)
        break;

      from = next;
      continue;
    }

    // Without parts the file can only start again, and a server that never answered won't now.
    if (!down.answered || !down.parts.total)
      break;

    tries = down.parts.at[(size_t)part] > before ? 0 : tries + 1;

    if (tries > TRIES)
      break;

    for (int i = 0; i < 15 && !down.stop; ++i) {
      usleep(200000);
      down.tell(0); // the user can stop it here too
    }

    from = url; // the address GitHub sends us to works for a while only
    hops = 0;
  }

  down.stop = true;
  return false;
}

inline bool download(Download &down, const std::string &url) {
  const int count = (int)down.parts.at.size();
  std::vector<std::thread> others;
  int first = 0;
  bool started = false;

  while (first < count && down.parts.finished((size_t)first))
    ++first;

  if (first == count)
    return true;

  const bool fine = get_part(down, url, url, first, [&](const std::string &from) {
    for (int part = first + 1; !started && part < count; ++part)
      if (!down.parts.finished((size_t)part))
        others.emplace_back([&down, &url, from, part] { get_part(down, url, from, part, nullptr); });

    started = true;
  });

  for (std::thread &one : others)
    one.join();

  return fine && !down.stop;
}

// With `sum`, the checksum the file must have, a download that breaks off stays there, and the next
// call for the same file goes on with it. Who asks checks the file, and deletes it with its ".parts".
// Apps wait for each other. What needs one connection (the list, BetterPS5 itself) doesn't wait for them.
inline bool fetch(const std::string &url, const std::string &path, const std::string &sum,
                  const Progress &progress = nullptr, int connections = CONNECTIONS) {
  static std::mutex big;
  const std::unique_lock guard = connections > 1 ? std::unique_lock(big) : std::unique_lock<std::mutex>();
  static Api api;
  static const bool ready = start(api);
  const std::string notes = sum.empty() ? "" : path + ".parts";
  bool fine = false, keep = false;

  if (!ready)
    return false;

  // Not every server sends a file in parts. Then one connection gets it whole, from the start.
  for (const bool whole : {false, true}) {
    struct stat old;
    Parts parts(whole ? 1 : (size_t)connections);
    const bool going_on = !whole && !stat(path.c_str(), &old) && parts.load(notes, sum, (uint64_t)old.st_size);
    const int file = open(path.c_str(), O_WRONLY | O_CREAT | (going_on ? 0 : O_TRUNC), 0600);

    if (file < 0) {
      hen_log(ERROR, "[Store] Could not write %s: %s", path.c_str(),
              sce_error(errno).c_str());
      return false;
    }

    if (going_on)
      hen_log(INFO, "[Store] Going on with a download at %llu of %llu bytes", (unsigned long long)parts.done(),
              (unsigned long long)parts.total);

    Download down{.api = api, .file = file, .progress = progress, .parts = parts, .notes = notes, .sum = sum};

    fine = download(down, url);
    keep = !fine && !down.stopped && !down.full && !down.only_whole && !notes.empty() && down.parts.done();

    if (keep)
      down.note();
    if (close(file))
      fine = keep = false;
    if (fine || down.stopped || !down.only_whole)
      break;
  }

  if (!keep && !notes.empty())
    unlink(notes.c_str());
  if (!keep && !fine)
    unlink(path.c_str());

  return fine;
}

} // namespace http
