// A tiny web server for the home menu: only on 127.0.0.1, one question of at most 32 KB at a time.
// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include <functional>
#include <cstring>
#include <string>

#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <sys/time.h>
#include <unistd.h>

// Gets "GET /status" or "POST /install?id=...", and what was sent with it on a second line. Gives back JSON.
// "" means there is no such thing.
using Answer = std::function<std::string(const std::string &question)>;

inline int listen_here(int port) {
  const int server = socket(AF_INET, SOCK_STREAM, 0), yes = 1;
  sockaddr_in address{};

  address.sin_family = AF_INET;
  address.sin_port = htons((uint16_t)port);
  address.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
  setsockopt(server, SOL_SOCKET, SO_REUSEADDR, &yes, sizeof(yes));

  if (server >= 0 && !bind(server, (sockaddr *)&address, sizeof(address)) && !listen(server, 8))
    return server;
  if (server >= 0)
    close(server);

  return -1;
}

inline void serve_one(int client, const Answer &answer) {
  const timeval patience{2, 0};
  std::string request;
  char buffer[1024];
  ssize_t count;

  setsockopt(client, SOL_SOCKET, SO_RCVTIMEO, &patience, sizeof(patience));
  setsockopt(client, SOL_SOCKET, SO_SNDTIMEO, &patience, sizeof(patience));

  while (request.find("\r\n\r\n") == request.npos && request.size() < 8192 &&
         (count = recv(client, buffer, sizeof(buffer), 0)) > 0)
    request.append(buffer, (size_t)count);

  const size_t head = request.find("\r\n\r\n");
  size_t length = 0;

  for (const char *name : {"\r\nContent-Length:", "\r\ncontent-length:"})
    if (const size_t at = request.find(name); at < head)
      length = strtoul(request.c_str() + at + strlen(name), nullptr, 10);

  while (head != request.npos && length <= 32768 && request.size() < head + 4 + length && (count = recv(client, buffer, sizeof(buffer), 0)) > 0)
    request.append(buffer, (size_t)count);

  const size_t space = request.find(' ');
  const size_t end = space == request.npos ? space : request.find(' ', space + 1);
  std::string status = "400 Bad Request", body;

  // Web pages in the PS5's browser always say where they are from. They get nothing.
  if (end != request.npos && head != request.npos && request.size() >= head + 4 + length) {
    if (request.find("\r\nOrigin:") != request.npos || request.find("\r\norigin:") != request.npos)
      status = "403 Forbidden";
    else {
      body = answer(request.substr(0, end) + (length ? "\n" + request.substr(head + 4, length) : ""));
      status = body.empty() ? "404 Not Found" : "200 OK";
    }
  }

  if (body.empty())
    body = "{}";

  const std::string reply = "HTTP/1.1 " + status + "\r\nContent-Type: application/json\r\nContent-Length: " +
                            std::to_string(body.size()) + "\r\nConnection: close\r\n\r\n" + body;

  for (size_t sent = 0; sent < reply.size(); sent += (size_t)count)
    if ((count = send(client, reply.data() + sent, reply.size() - sent, 0)) <= 0)
      break;

  close(client);
}

// Never returns. Rest mode can break the listening socket, so it is made again when it fails.
inline void serve(int port, const Answer &answer) {
  for (;;) {
    const int server = listen_here(port);

    for (int client; server >= 0 && (client = accept(server, nullptr, nullptr)) >= 0;)
      serve_one(client, answer);

    if (server >= 0)
      close(server);

    sleep(1);
  }
}
