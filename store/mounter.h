// Asks ShadowMount+ (port 10101) to let go of an app, to take it off the home screen, or if it is installing.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include "json.h"

#include <string>

#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <sys/time.h>
#include <unistd.h>

// Its whole answer, "" when there is none.
inline std::string mounter_reply(const std::string &what, const std::string &body, int port, int seconds) {
  const std::string question = "POST /api/v1/" + what + " HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Type: application/json\r\nContent-Length: " +
                               std::to_string(body.size()) + "\r\nConnection: close\r\n\r\n" + body;
  const int server = socket(AF_INET, SOCK_STREAM, 0);
  const timeval patience{seconds, 0};
  sockaddr_in address{};
  std::string reply;
  char buffer[1024];

  address.sin_family = AF_INET;
  address.sin_port = htons((uint16_t)port);
  address.sin_addr.s_addr = htonl(INADDR_LOOPBACK);

  if (server < 0)
    return "";

  setsockopt(server, SOL_SOCKET, SO_RCVTIMEO, &patience, sizeof(patience));
  setsockopt(server, SOL_SOCKET, SO_SNDTIMEO, &patience, sizeof(patience));

  if (!connect(server, (sockaddr *)&address, sizeof(address)) &&
      send(server, question.data(), question.size(), 0) == (ssize_t)question.size())
    for (ssize_t count; reply.size() < 65536 && (count = recv(server, buffer, sizeof(buffer), 0)) > 0;)
      reply.append(buffer, (size_t)count);

  close(server);
  return reply;
}

// what: "unmount", "uninstall", or "scan" to look for new apps right now. Gives "" when it did, "missing" when it doesn't know the app, else why not.
inline std::string ask_mounter(const std::string &what, const std::string &id, int port = 10101) {
  const std::string reply = mounter_reply((what == "scan" ? "" : "games/") + what, "{\"title_id\":\"" + id + "\"}", port, 20);
  const size_t code = reply.find(' '), start = reply.find("\r\n\r\n");

  if (code == reply.npos || start == reply.npos)
    return "off";
  if (!reply.compare(code + 1, 3, "200"))
    return "";
  if (!reply.compare(code + 1, 3, "404"))
    return "missing";

  const nlohmann::json answer = nlohmann::json::parse(reply.substr(start + 4), nullptr, false);

  for (const char *name : {"error_reason", "error"})
    if (answer.is_object() && answer.contains(name) && answer[name].is_string() && !answer[name].get<std::string>().empty())
      return answer[name].get<std::string>();

  return "error " + reply.substr(code + 1, 3);
}

// It installs packages from USB. That goes on while the menu is closed.
inline bool mounter_installs(int port = 10101) {
  const std::string reply = mounter_reply("games/storage/status", "{}", port, 5);
  const size_t start = reply.find("\r\n\r\n");
  const nlohmann::json answer = start == reply.npos ? nlohmann::json() : nlohmann::json::parse(reply.substr(start + 4), nullptr, false);

  return answer.is_object() && answer.contains("active") && answer["active"].is_boolean() && answer["active"].get<bool>();
}
