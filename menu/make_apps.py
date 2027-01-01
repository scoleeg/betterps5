"""Writes the list of known apps in look.js. Usage: python3 -I make_apps.py <checkout of github.com/darkxex/ps5-homebrew-catalog>"""
import collections, glob, json, os, re, sys

LOOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "look.js")
TABS = {"emulators": "emulators", "music": "media", "video": "media", "console-ports": "games", "pc-ports": "games"}  # the rest is homebrew
MINE = {("FAKE78001", "Just Shapes & Beats"): "games"}  # not in the catalogue

apps = dict(MINE)
for file in glob.glob(os.path.join(sys.argv[1], "apps", "*.json")):
    app = json.load(open(file, encoding="utf-8"))
    if not re.fullmatch(r"[A-Z]{4}\d{5}", app["titleid"]):
        sys.exit("bad ID in " + file)
    apps[app["titleid"], app["name"].split(" (")[0]] = TABS.get(app["category"], "homebrew")

by_id = collections.defaultdict(set)
for (title, _), tab in apps.items():
    by_id[title].add(tab)

plain, named = collections.defaultdict(set), []
for (title, name), tab in sorted(apps.items()):
    # Games from the shop have IDs up to PPSA3xxxx. There, and where two apps share an ID, the name has to fit too.
    if len(by_id[title]) > 1 or (re.match("PPSA[0-3]", title) and tab != "games"):
        named.append([title, name, tab])
    elif tab != "homebrew":  # that is where an unknown app goes anyway
        plain[tab].add(title)

lines = ["  var APPS = {"] + ['    %s: "%s",' % (tab, " ".join(sorted(plain[tab]))) for tab in ("games", "media", "emulators")]
lines += ["  };", "  var NAMED = ["] + ["    %s," % json.dumps(entry) for entry in named] + ["  ];"]
text = open(LOOK, encoding="utf-8").read()
start, end = "  // made by make_apps.py\n", "  // end of make_apps.py\n"
before, rest = text.split(start)
open(LOOK, "w", encoding="utf-8").write(before + start + "\n".join(lines) + "\n" + end + rest.split(end)[1])
print({tab: len(ids) for tab, ids in plain.items()}, len(named), "by name")
