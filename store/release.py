#!/usr/bin/env python3
# Makes what goes into an official release on GitHub, in out/release: betterps5.elf and update.signed, the note that
# tells BetterPS5 there is a new version. Upload both, and mark test versions as "pre-release", so nobody is offered them.
#   python3 -I store/release.py ADDRESS "What's new"     one change per line, each gets a bullet point. ADDRESS: where betterps5.elf will be, https://github.com/.../releases/download/v1.0/betterps5.elf
#   python3 -I store/release.py --test
# Build first, with UPDATE_URL=https://github.com/.../releases/latest/download/update.signed
# SPDX-License-Identifier: GPL-3.0-or-later
import hashlib, json, re, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KEY = Path.home() / ".config/betterps5/list-key.pem"
FIRMWARE = [f"{int(one, 16) >> 8:x}.{int(one, 16) & 255:02x}" for one in re.search(r"kLowest = (0x\w+), kHighest = (0x\w+);", (ROOT / "starter/guard.h").read_text()).groups()]


def make(elf, version, address, news, out, key):
    news = "\n".join("\u2022 " + line.strip() for line in news.splitlines() if line.strip())  # one change per line, the PS5 shows them as a list
    if not re.fullmatch(r"\d+(\.\d+)*", version) or not address.startswith("https://") or not 0 < len(news.encode()) <= 600:
        raise ValueError("a version like 1.0, a https address and a text of at most 600 letters")
    if version.encode() + b"\0" not in elf:
        raise ValueError("this betterps5.elf isn't version " + version)
    note = json.dumps({"kind": "BetterPS5", "version": version, "firmware": FIRMWARE, "url": address, "sha256": hashlib.sha256(elf).hexdigest(), "size": len(elf), "news": news}, ensure_ascii=False).encode()
    with tempfile.TemporaryDirectory() as folder:
        text, signature = Path(folder) / "text", Path(folder) / "signature"
        text.write_bytes(note)
        subprocess.run(["openssl", "pkeyutl", "-sign", "-rawin", "-inkey", key, "-in", text, "-out", signature], check=True)
        signed = signature.read_bytes() + note
    out.mkdir(parents=True, exist_ok=True)
    (out / "betterps5.elf").write_bytes(elf)
    (out / "update.signed").write_bytes(signed)
    return note


def test():
    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        subprocess.run(["openssl", "genpkey", "-algorithm", "ed25519", "-out", folder / "key"], check=True)
        note = json.loads(make(b"x1.2\0y", "1.2", "https://x/b.elf", "New\n\n Faster", folder / "out", folder / "key"))
        assert note["news"] == "\u2022 New\n\u2022 Faster"
        assert note["firmware"] == ["8.00", "14.42"]
        assert note["size"] == 6 and (folder / "out/update.signed").stat().st_size > 64
        for wrong in (("1.3", "https://x", "New"), ("1.2", "http://x", "New"), ("1.2", "https://x", ""), ("../1", "https://x", "New")):
            try:
                make(b"x1.2\0y", *wrong, folder / "bad", folder / "key")
            except ValueError:
                continue
            raise AssertionError(wrong)
    print("release tool ok")


if __name__ == "__main__":
    if "--test" in sys.argv:
        test()
    elif len(sys.argv) == 3:
        print(make((ROOT / "out/betterps5.elf").read_bytes(), (ROOT / "VERSION").read_text().strip(), sys.argv[1], sys.argv[2], ROOT / "out/release", KEY).decode())
    else:
        sys.exit("release.py ADDRESS \"What's new\"")
