#!/usr/bin/env python3
# Makes our list (apps.json) from ProsperoStore's open catalogue and our own changes (changes.json), and signs it.
#   python3 -I store/update_list.py          fetch the catalogue, make the list, then sign
#   python3 -I store/update_list.py --sign   only sign, after changing apps.json by hand
#   python3 -I store/update_list.py --test   check this program itself
#
# changes.json: "apps" has our sentence, tab and filters for every app we show. All of them show to everyone.
# "ideas" are the parts of Discover, in turn a row and a banner. The first three of a banner need a picture of their own.
# "out" has the apps we leave out, and why: commercial, downloads, store, payload, menu, psn, account, paid, crashes,
# same_id (the PS5 can hold one app per ID), not_an_app. An app that is in neither is new: it is named, not added.
#
# The catalogue: https://github.com/darkxex/ps5-homebrew-catalog, GPL-3.0, open to other stores (docs/api.md there).
# SPDX-License-Identifier: GPL-3.0-or-later
import hashlib, io, json, os, re, subprocess, sys, tempfile, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
KEY = Path.home() / ".config/betterps5/list-key.pem"
SEEN = KEY.with_name("catalogue-sequence")
CATALOGUE = "https://prosperostore.net/api/v1/"
CATALOGUE_KEYS = ("MCowBQYDK2VwAyEAhzkb8WmOzvEBv14p3IWF7llH1XHhlHDedBHF07E3tc8=", "MCowBQYDK2VwAyEAUJvPq37ftOXtI2OUiFF8bvJlfBO2t/K/aZyJidmw3Xs=")
FILE = ("version", "inside", "url", "sha256", "size", "disk")


def web(url, most):
    request = urllib.request.Request(url, headers={"User-Agent": "homebrew-store"})
    with urllib.request.urlopen(request, timeout=30) as answer:
        data = answer.read(most + 1)
    if len(data) > most:
        raise ValueError("bigger than it should be")
    return data


def numbers(version):  # the same comparison as newer() in installer.h
    return [int(n) for n in re.findall(r"\d+", version)]


class Far(io.RawIOBase):
    """A file on the internet, read in pieces, so looking into a zip doesn't download it."""

    def __init__(self, url):
        with self.part(url, 0, 0) as answer:
            self.size, self.url, self.at = int(answer.headers["Content-Range"].split("/")[1]), answer.geturl(), 0

    def part(self, url, first, last):
        return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "homebrew-store", "Range": "bytes=%d-%d" % (first, last)}), timeout=30)

    def seekable(self):
        return True

    def readable(self):
        return True

    def tell(self):
        return self.at

    def seek(self, to, whence=0):
        self.at = to + (0, self.at, self.size)[whence]
        return self.at

    def readinto(self, buffer):
        if self.at >= self.size or not len(buffer):
            return 0
        with self.part(self.url, self.at, min(self.size, self.at + len(buffer)) - 1) as answer:
            data = answer.read(len(buffer))
        buffer[:len(data)] = data
        self.at += len(data)
        return len(data)


def inside(file, app_id):
    """The version and unpacked size of an app, or an error when our installer wouldn't take it (see unpack.h)."""
    with zipfile.ZipFile(file) as file:
        names = set(file.namelist())
        tops = [name[:-9] for name in names if name.endswith("/eboot.bin") and name[:-9] + "sce_sys/param.json" in names]
        tops = [one for one in tops if ("/" + one).endswith("/%s/" % app_id)] or tops
        if len(tops) != 1:
            raise ValueError("isn't packed as one app folder")
        top = tops[0]
        info = json.loads(file.read(top + "sce_sys/param.json"))
        if info.get("titleId") != app_id:
            raise ValueError("calls itself %s" % info.get("titleId"))
        return info["contentVersion"], sum(one.file_size for one in file.infolist() if one.filename.startswith(top))


def catalogue():
    """Every app in the catalogue by its ID there, only when it is signed by them and not older than last time."""
    manifest = web(CATALOGUE + "manifest.json", 4 << 20)
    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        (folder / "m").write_bytes(manifest)
        (folder / "s").write_bytes(web(CATALOGUE + "manifest.sig", 1000))
        def signed(key):
            (folder / "k").write_text("-----BEGIN PUBLIC KEY-----\n%s\n-----END PUBLIC KEY-----\n" % key)
            return not subprocess.run(["openssl", "pkeyutl", "-verify", "-rawin", "-pubin", "-inkey", folder / "k", "-in", folder / "m", "-sigfile", folder / "s"], capture_output=True).returncode
        if not any(signed(key) for key in CATALOGUE_KEYS):
            raise ValueError("the catalogue isn't signed by ProsperoStore")
    manifest = json.loads(manifest)
    if manifest["sequence"] < (int(SEEN.read_text()) if SEEN.exists() else 0):
        raise ValueError("the catalogue is older than last time")

    def part(name):
        data = web(CATALOGUE + name, 16 << 20)
        if hashlib.sha256(data).hexdigest() != manifest["files"][name]:
            raise ValueError(name + " isn't the signed one. Try again in a few minutes.")
        return json.loads(data)

    index = part("index.json")
    there = {one["id"]: one for one in index["apps"] + index.get("shared", []) if one["status"] == "available"}
    with ThreadPoolExecutor(6) as pool:
        for one in pool.map(part, ["apps/%s.json" % name for name in there]):
            there[one["id"]].update(one)
    SEEN.write_text(str(manifest["sequence"]))
    return there


def newer(app, there):
    """The changed fields when the catalogue has another version, else None."""
    if app and there["version"] == app["version"] and there["sha256"] == app["sha256"]:
        return None
    if there["format"] != "zip":
        raise ValueError("it is a %s" % there["format"])
    file = Far(there["artifact_url"])
    if file.size != there["size"]:
        raise ValueError("the file isn't the one in the catalogue")
    version, disk = inside(io.BufferedReader(file, 1 << 18), there["titleid"])
    return {"version": there["version"], "released": there["released"][:10], "size": there["size"], "url": there["artifact_url"],
            "sha256": there["sha256"], "inside": version, "disk": disk}


def take(app, change):
    """Puts the new version in the list. The one it replaces stays, for people who want to go back."""
    if app and numbers(change["inside"]) > numbers(app["inside"]):
        app["older"] = {name: app[name] for name in FILE}
    app.update(change)
    app["news"] = ""


def entry(ours, there, was):
    """One line of our list: our words, their facts. Without a usable new version the last one stays."""
    app, problem = dict(was or {}), ""
    try:
        change = newer(was, there)
        if change:
            take(app, change)
    except Exception as why:  # one bad app must not stop the others
        problem = str(why) or repr(why)
    if "url" not in app:
        return None, problem
    words = {"id": there["titleid"], "name": ours.get("name", there["name"]), "text": ours["text"], "tab": ours["tab"], "tags": ours["tags"],
             "players": ours.get("players", ""), "news": app["news"], "by": there["author"], "version": app["version"], "released": app["released"],
             "popular": there["downloads"] or 0, "icon": there["icon_small"] or "", "art": there["backdrop"] or "", "shots": ours.get("shots", [])}
    rest = {name: app[name] for name in ("size", "url", "sha256", "inside", "disk", "older") if name in app}
    return {**words, **rest}, problem


def printable(text):  # release notes are other people's text, so nothing in them may steer the terminal
    return "".join(c for c in text if c.isprintable() or c == "\n")


def load(path):
    return json.loads(path.read_text())


def write(path, wanted):
    lines = lambda items: ",\n".join(json.dumps(item, ensure_ascii=False) for item in items)
    text = '{\n"number": %d,\n"ideas": [\n%s\n],\n"apps": [\n%s\n]\n}\n' % (
        wanted["number"], lines(wanted["ideas"]), lines(wanted["apps"]))
    if json.loads(text) != wanted:
        raise ValueError("apps.json has a part this program doesn't know")
    fresh = path.with_suffix(".new")
    fresh.write_text(text)
    fresh.replace(path)


def sign(path, out, key):
    """Raises the number and writes the signature followed by the list, as online.h reads it."""
    wanted = load(path)
    wanted["number"] += 1
    write(path, wanted)
    with tempfile.TemporaryDirectory() as folder:
        signature = Path(folder) / "signature"
        subprocess.run(["openssl", "pkeyutl", "-sign", "-rawin", "-inkey", key, "-in", path, "-out", signature], check=True)
        out.write_bytes(signature.read_bytes() + path.read_bytes())
    return wanted["number"]


def main():
    path = HERE / "apps.json"
    if "--sign" not in sys.argv:
        wanted, changes, there = load(path), load(HERE / "changes.json"), catalogue()
        was = {app["id"]: app for app in wanted["apps"]}
        names = [name for name in changes["apps"] if name in there]
        with ThreadPoolExecutor(12) as pool:
            made = list(pool.map(lambda name: entry(changes["apps"][name], there[name], was.get(there[name]["titleid"])), names))
        for name, (app, problem) in zip(names, made):
            old = app and was.get(app["id"])
            if problem:
                print("%s, %s: %s. %s" % (name, printable(there[name]["name"]), printable(problem), "The version we had stays." if app else "LEFT OUT."))
            elif old and old["version"] != app["version"]:
                print("%s: %s -> %s%s" % (app["name"], old["version"], printable(app["version"]),
                      "" if numbers(app["inside"]) > numbers(old["inside"]) else ". The number inside didn't go up, so people who have it aren't offered this update"))
        gone = [name for name in changes["apps"] if name not in there]
        fresh = [name for name in there if name not in changes["apps"] and name not in changes["out"]]
        print("".join("GONE from the catalogue, so from our list: %s\n" % name for name in gone), end="")
        print("".join("NEW, not in our list until it is in changes.json: %s, %s: %s\n" % (name, printable(there[name]["name"]), printable(there[name]["description"])[:200]) for name in fresh), end="")
        wanted["ideas"], wanted["apps"] = changes["ideas"], [app for app, _ in made if app]
        if len({app["id"] for app in wanted["apps"]}) != len(wanted["apps"]):
            raise ValueError("two apps with the same ID")
        if len(wanted["apps"]) < len(was) * 0.9:
            raise ValueError("more than a tenth of the apps would disappear, so nothing was changed")
        write(path, wanted)
        print("%d apps." % len(wanted["apps"]))
    if sys.stdin.isatty() and input("Sign the list? y/n: ").strip().lower() == "y":
        number = sign(path, HERE / "list.signed", KEY)
        print("Signed list %d: store/list.signed. Nothing was published." % number)


def test():
    def pack(names, version="01.002.000"):
        out = io.BytesIO()
        with zipfile.ZipFile(out, "w") as file:
            for name in names:
                file.writestr(name, json.dumps({"contentVersion": version, "titleId": "PPSA00001"}) if name.endswith("param.json") else "1234")
        return out.getvalue()

    def fails(call):
        try:
            call()
        except Exception:
            return True

    good = pack(["PPSA00001/eboot.bin", "PPSA00001/sce_sys/param.json"])
    look = lambda data, app="PPSA00001": inside(io.BytesIO(data), app)
    assert look(good) == look(pack(["a/PPSA00001/eboot.bin", "a/PPSA00001/sce_sys/param.json", "b/eboot.bin", "b/sce_sys/param.json"]))
    extra = pack(["my-app-1.0/eboot.bin", "my-app-1.0/sce_sys/param.json", "readme.txt"])
    assert look(good) == look(extra) and look(good)[0] == "01.002.000" and look(good)[1] > 4  # only the app's own files count
    assert fails(lambda: look(good, "PPSA00002")) and fails(lambda: look(pack(["eboot.bin", "sce_sys/param.json"])))
    assert fails(lambda: look(pack(["a/eboot.bin", "a/sce_sys/param.json", "b/eboot.bin", "b/sce_sys/param.json"])))
    assert fails(lambda: look(pack(["PPSA00001/sce_sys/param.json"]))) and fails(lambda: look(b"nonsense"))
    assert numbers("01.002.000") == numbers("1.2.0") and numbers("1.10.0") > numbers("1.9.0")

    global Far
    real, app = Far, {"id": "PPSA00001", "version": "1.1.0", "sha256": "0" * 64}
    there = {"id": "PPSA00001", "titleid": "PPSA00001", "version": "1.2.0", "sha256": hashlib.sha256(good).hexdigest(), "format": "zip", "size": len(good), "artifact_url": "https://x/a.zip",
             "released": "2026-12-31T00:00:00Z", "name": "Their name", "author": "Someone", "downloads": None, "icon_small": "https://x/i", "backdrop": None}
    Far = lambda url: type("Near", (io.BytesIO,), {"size": len(good)})(good)
    assert newer(app, there)["inside"] == "01.002.000" and newer({**app, **there}, there) is None
    assert fails(lambda: newer(app, {**there, "size": 1})) and fails(lambda: newer(app, {**there, "format": "ffpkg"}))
    old = {**app, "inside": "01.001.000", "url": "https://x/old.zip", "size": 1, "disk": 2, "name": "One", "news": "Old news", "released": "2026-01-01"}
    first, second = dict(old), dict(old)
    take(first, newer(app, there))
    take(second, {**newer(app, there), "inside": "1.1.0"})  # nobody would be offered this one, so nobody can go back from it
    assert first["url"] == "https://x/a.zip" and first["older"] == {k: old[k] for k in FILE} and "older" not in second and not first["news"]
    ours = {"text": "Ours", "tab": "games", "tags": ["Racing"]}
    made, problem = entry(ours, there, old)
    assert not problem and made["text"] == "Ours" and made["name"] == "Their name" and made["popular"] == 0 and made["art"] == "" and made["older"]["inside"] == "01.001.000"
    assert entry({**ours, "name": "Our name"}, there, None)[0]["name"] == "Our name" and "older" not in entry(ours, there, None)[0]
    kept, problem = entry(ours, {**there, "size": 1}, old)  # a bad new file: the version we had stays
    assert problem and kept["url"] == "https://x/old.zip" and kept["news"] == "Old news" and entry(ours, {**there, "size": 1}, None)[0] is None
    Far = real
    changes, now = load(HERE / "changes.json"), load(HERE / "apps.json")
    assert not set(changes["apps"]) & set(changes["out"]) and all(a["text"] and a["tags"] and a["tab"] in ("games", "media", "emulators", "tools") for a in changes["apps"].values())
    assert {name for idea in changes["ideas"] for name in idea["apps"]} <= {app["id"] for app in now["apps"]} and not any(re.search("payload|jailbr", a["text"], re.I) for a in changes["apps"].values())
    art = {app["id"]: app["art"] for app in now["apps"]}
    assert changes["out"]["PPSA11453"] == "commercial" and not [app["id"] for app in now["apps"] if changes["out"].get(app["id"], "same_id") != "same_id"]
    assert changes["ideas"] == now["ideas"] and all(len(idea["apps"]) > 2 and len(set(idea["apps"])) == len(idea["apps"]) for idea in now["ideas"]) and all(art[name] for idea in now["ideas"][1::2] for name in idea["apps"][:3])
    assert printable("a\x1b[2Jb\nc") == "a[2Jb\nc"

    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        key, public, copy, out = folder / "key", folder / "public", folder / "apps.json", folder / "list.signed"
        copy.write_bytes((HERE / "apps.json").read_bytes())
        was = load(copy)
        write(copy, was)
        assert copy.read_bytes() == (HERE / "apps.json").read_bytes()  # only real changes show up in git
        assert fails(lambda: write(copy, {**was, "more": 1})) and load(copy) == was
        subprocess.run(["openssl", "genpkey", "-algorithm", "ed25519", "-out", key], check=True)
        subprocess.run(["openssl", "pkey", "-in", key, "-pubout", "-out", public], check=True)
        assert sign(copy, out, key) == was["number"] + 1 == load(copy)["number"] and out.read_bytes()[64:] == copy.read_bytes()
        (folder / "s").write_bytes(out.read_bytes()[:64])
        subprocess.run(["openssl", "pkeyutl", "-verify", "-rawin", "-pubin", "-inkey", public, "-in", copy, "-sigfile", folder / "s"], check=True, stdout=subprocess.DEVNULL)
    print("list tool ok")


if __name__ == "__main__":
    test() if "--test" in sys.argv else main()
