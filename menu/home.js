/*
BetterPS5: hides Sony's store, promo and All Apps tiles on the home screen.
Cut down from nexHEN's home.js, Copyright (C) 2026 ItsJokerZz, GPL version 3 or later.
*/
(function (g) {
  var NX = g.__nexhen;
  var access = NX && NX.access();
  var SONY_TILES = {NPXS40037: 1, NPXS40047: 1, NPXS40053: 1, NPXS40056: 1, NPXS40063: 1, NPXS40305: 1};
  var logged = {};

  if (!access || !access.kind) {
    if (NX)
      NX.log("BetterPS5", "no module access, tiles stay as they are");
    return;
  }

  function visible(list, space) {
    var out = list.filter(function (tile) {
      return !tile || !SONY_TILES[tile.titleId];
    });
    var line = space + ": " + list.length + " tiles, " + out.length + " left; " +
               list.map(function (tile) {
                 return tile ? tile.titleId + " " + tile.experienceName : "empty";
               }).join(" | ");

    if (logged[space] !== line) {
      logged[space] = line;
      NX.log("BetterPS5", "tiles " + line);
    }

    return out.length ? out : list;
  }

  function isList(exports) {
    var probe = exports.default("game");

    return !!probe && Array.isArray(probe.init) && typeof probe.write === "function";
  }

  function isFamily(exports) {
    var family = exports.default;

    return typeof family === "function" && typeof family.remove === "function" &&
           typeof family.setShouldRemove === "function" && isList(exports);
  }

  function isJotai(exports) {
    return typeof exports.atom === "function" && typeof exports.Provider !== "undefined";
  }

  function known(id, test) {
    try {
      var exports = access.require(id);

      return test(exports) ? [{id: id, exports: exports}] : [];
    } catch (e) {
      return [];
    }
  }

  // Modules 46 and 7 are where nexHEN finds these first; the search is its fallback.
  function patchList() {
    var lists = known(46, isList);
    var jotai = known(7, function (exports) { return typeof exports.atom === "function"; });

    if (!lists.length || !jotai.length) {
      lists = NX.modules(isFamily);
      jotai = NX.modules(isJotai);

      if (!jotai.length)
        jotai = NX.modules(isJotai, true);
    }

    if (lists.length !== 1 || !jotai.length)
      return "not found (" + lists.length + " lists, " + jotai.length + " jotai)";

    var original = lists[0].exports.default;
    var made = {};
    var family = function (space) {
      if (space !== "game" && space !== "media")
        return original(space);

      if (!made[space]) {
        var source = original(space);

        made[space] = jotai[0].exports.atom(function (get) {
          var list = get(source);

          return Array.isArray(list) ? visible(list, space) : list;
        }, function (get, set, update) {
          set(source, update);
        });
      }

      return made[space];
    };

    for (var k in original)
      family[k] = original[k];

    lists[0].exports.default = family;
    return lists[0].exports.default === family ? "patched in module " + lists[0].id
                                               : "could not be replaced";
  }

  try {
    NX.log("BetterPS5", "tile list " + patchList());
  } catch (e) {
    NX.log("BetterPS5", "tile list failed: " + e);
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
