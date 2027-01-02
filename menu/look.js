/*
BetterPS5: the look of the home menu. Runs before the menu's own code, in the home screen and in the game page.
How the row, the game page and the tabs are changed is taken from ZhiThemes by Zhi
(github.com/itsRealZhi/ZhiThemes), whose extra tabs follow AniketosHEN. Which app is what comes from
darkxex's catalogue (github.com/darkxex/ps5-homebrew-catalog). GPL version 3 or later.
*/
(function (g) {
  // The menu is a few separate apps: home, page (logo and Play of a game), media (the same for media apps) and library.
  var APP = g.__betterps5App || "home";
  // Pixels of a 1920x1080 screen. Sony's own: tile 106, selected 168, row top 126.
  var TILE = 196, FOCUS = 248, CORNERS = 20, ROW_TOP = 718, PLAY_UP = 283, BAR = 126, GAP_NEXT = 20;
  var FADE_IN = 730, FADE_OUT = 530, FADE_WAIT = 80;  // like opening and closing Sony's Settings, measured. The wait is for drawing the page, or the start of the fade gets lost
  // Our names for the tabs, and the menu's own. The order is the one on the screen.
  var SPACE = {games: "game", homebrew: "betterps5_homebrew", media: "media", emulators: "betterps5_emulators"};
  var NAMES = {betterps5_homebrew: "Homebrew", betterps5_emulators: "Emulators"};
  var PAGE = "betterps5-page", LIBRARY = /^NPXS(40071|40139)$/;  // the two libraries have a list below the tiles and no Play above
  var TITLES = {games: "Games", homebrew: "Homebrew", media: "Media", emulators: "Emulators"};
  var MOVE = "betterps5:move?", BIN = "betterps5:delete?";
  var USELESS = /^MENU_ID_(CHECK_PATCH|UPDATE_HISTORY|SAVE_DATA_MANAGEMENT_\w+|INTELLECTUAL_PROPERTY_NOTICES|APPLICATION_REMOVE_FROM_HOME)$/;
  // Not from the shop: Sony's IDs are CUSA, PPSA0 to PPSA3 and a few Asian ones like PLJM and ELAS.
  // shortcut: a guess for apps the list below doesn't know, raise the 3 when Sony's numbers get there.
  var HOMEBREW = /^(?!NPXS|CUSA|PPSA[0-3]|[EP][CL][AJ][SM])[A-Z]{4}\d{5}$/;
  var EMULATOR = /emulat|retroarch|ppsspp|pcsx2|rpcs3|duckstation|swanstation|dolphin|melonds|mgba|scummvm/i;
  var GALLERY = "NPXS40075", GAMES = "NPXS40071";  // GAMES: the Game Library
  var TOOLS = /^(PLDM00001|FAKE10101)$/;  // Payload Manager and ShadowMount+: BetterPS5 does their work, so they only show with "Show system tools"
  var SHOPS = ["PPSA99000", "PPSA92000"];  // ProsperoStore, RecompStore. Not the ones that download commercial games
  var HIDDEN = /^NPXS40(037|047|053|056|063|305)$/;  // the tiles home.js takes out
  // made by make_apps.py
  var APPS = {
    games: "BNTL00001 CBTP00016 FAKE78001 FAKE78002 FAKE99603 FWRG00001 PPSA09009 PPSA09010 PPSA09011 PPSA19111 PPSA20040 PPSA26370 PPSA26371 PPSA26381 PPSA26382 PPSA26383 PPSA27027 PPSA39390 PPSA39393 PPSA47402 PPSA59322 PPSA64064 PPSA64065 PPSA69421 PPSA69423 PPSA69424 PPSA69428 PPSA69431 PPSA70727 PPSA73642 PPSA74207 PPSA75866 PPSA77022 PPSA77023 PPSA77025 PPSA77028 PPSA77032 PPSA89215 PPSA90121 PPSA90212 PPSA90213 PPSA90310 PPSA90505 PPSA92006 PPSA92008 PPSA92041 PPSA92042 PPSA92043 PPSA92046 PPSA92064 PPSA93100 PPSA93303 PPSA94002 PPSA94003 PPSA94004 PPSA94202 PPSA95454 PPSA96464 PPSA96505 PPSA98001 PPSA98371 PPSA98511 PPSA98512 PPSA98513 PPSA98514 PPSA98537 PPSA98538 PPSA98638 PPSA99007 PPSA99010 PPSA99020 PPSA99023 PPSA99025 PPSA99027 PPSA99031 PPSA99193 PPSA99212 PPSA99213 PPSA99214 PPSA99264 PPSA99300 PPSA99302 PPSA99305 PPSA99308 PPSA99309 PPSA99310 PPSA99312 PPSA99313 PPSA99314 PPSA99316 PPSA99319 PPSA99320 PPSA99322 PPSA99323 PPSA99330 PPSA99343 PPSA99404 PPSA99405 PPSA99423 PPSA99438 PPSA99500 PPSA99517 PPSA99536 PPSA99604 PPSA99605 PPSA99606 PPSA99616 PPSA99620 PPSA99621 PPSA99630 PPSA99640 PPSA99641 PPSA99643 PPSA99660 PPSA99666 PPSA99670 PPSA99680 PPSA99690 PPSA99728 PPSA99737 PPSA99813 PPSA99874 PPSA99875 PPSA99888 PPSA99961",
    media: "NAVI00001 PLKR00001 PPSA47770 PPSA52005 PPSA66120 PPSA74126 PPSA77711 PPSA84840 PPSA84851 PPSA85300 PPSA88127 PPSA97350 PPSA98260 PPSA98427 PPSA98637 PPSA98686 PPSA98787 PPSA99001 PPSA99003 PPSA99015 PPSA99039 PPSA99061 PPSA99099 PPSA99141 PPSA99287 PPSA99288 PPSA99420 PPSA99461 PPSA99474 PPSA99477 PPSA99505 PPSA99515 PPSA99520 PPSA99991 PPSA99996 PPSA99997 YTMS00000",
    emulators: "FAKE77031 PPSA50011 PPSA50360 PPSA51855 PPSA58201 PPSA68091 PPSA83600 PPSA83601 PPSA90001 PPSA92280 PPSA93442 PPSA97358 PPSA97510 PPSA98510 PPSA98515 PPSA98567 PPSA98642 PPSA98643 PPSA98645 PPSA98646 PPSA98647 PPSA98649 PPSA98662 PPSA98720 PPSA99016 PPSA99021 PPSA99033 PPSA99064 PPSA99131 PPSA99142 PPSA99169 PPSA99170 PPSA99186 PPSA99203 PPSA99247 PPSA99248 PPSA99249 PPSA99251 PPSA99280 PPSA99303 PPSA99360 PPSA99764 PPSA99808 PPSA99921 PPSA99922 PPSA99924 PPSA99925 PPSA99927 PPSA99984",
  };
  var NAMED = [
    ["PPSA01153", "OliSe Player", "media"],
    ["PPSA06464", "PS64", "emulators"],
    ["PPSA09111", "Trofy", "homebrew"],
    ["PPSA11018", "PC5", "emulators"],
    ["PPSA11019", "Home5", "homebrew"],
    ["PPSA11453", "BlackBox", "homebrew"],
    ["PPSA13099", "NextPort Store", "homebrew"],
    ["PPSA13099", "NextPort Store", "homebrew"],
    ["PPSA17641", "SymphonyStation5", "media"],
    ["PPSA26384", "Roblox", "emulators"],
    ["PPSA27360", "PS5NAS", "homebrew"],
    ["PPSA28190", "Holy Bible", "homebrew"],
    ["PPSA28319", "Middle Ages Ping Pong", "homebrew"],
    ["PPSA39410", "VITA5", "homebrew"],
    ["PPSA99403", "NFS Black Box", "games"],
    ["PPSA99403", "PS5SXP", "emulators"],
    ["PPSA99480", "Ghost VR", "emulators"],
    ["PPSA99480", "RadioPS5", "media"],
    ["PPSA99841", "Estante", "homebrew"],
    ["PPSA99841", "Soulcalibur I PS5", "games"],
  ];
  // end of make_apps.py
  var React = null, native = null, cover = null, coverInside = null, page = null, cards = {}, sides = {};  // cards: the trophies card of each game
  var above = false, layers = {}, refs = {}, relink = null;
  // The colours of our background, the first is the normal one. make_light.py makes a picture for each, and tabs.h knows the names too.
  var COLOURS = [
    ["cyan", "Cyan", "#38cdea"],
    ["blue", "Blue", "#5b93ff"],
    ["purple", "Purple", "#a67cff"],
    ["pink", "Pink", "#ff80ba"],
    ["red", "Red", "#ff6a6a"],
    ["orange", "Orange", "#ff9d4d"],
    ["green", "Green", "#4fd68a"],
    ["gray", "Gray", "#b9c0cc"]
  ];
  var ASSETS = "/user/data/BetterPS5/assets/", BEAM = "file://" + ASSETS + "beam.png";

  function colour() {
    return COLOURS.filter(function (one) { return one[0] === moved.background; })[0] || COLOURS[0];
  }

  function backgroundFile() {
    return ASSETS + "light-" + colour()[0] + ".png";
  }

  var STANDARD = /\/bg_(hub_default|NPXS40071|NPXS40139)\.dds/;  // Sony's pictures for apps without one, and for the two libraries
  var homeStyle = null, lit = false, light = null;  // lit: our background is behind the home screen, and its light moves
  var veil = null, paint = null, picture = null, plain = false, play = null, music = null;  // veil: how much of the home screen shows. picture and music: what Sony wants behind it
  var sound = null, hubMargin = null, pageUp = 0, spaces = null, selected = "game", ours = {}, done = {}, user = 0, tile = null, menus = {}, shoulder = {}, shelf = null, opened = null, alone = false, moved = g.__betterps5Tabs || {};  // moved: {"PPSA99361": "games"}
  var stale = false, installed = null, sorts = {}, within = null, shelfPage = null;  // stale: the libraries still show their old lists. sorts: the sort menu of each open library. within: the page under the tiles you are in. shelfPage: where a library says which tab it is for

  var linking = null, sonySettings = null, show = null, redraw = null, known = {}, sonyMedia = {};  // known: every app on the PS5, by ID
  var shop = {step: "looking", apps: []}, usb = {step: "looking"}, watching = 0, care = null, missing = null, anyway = null;  // anyway: the app to start without asking whether its files are there

  function log(text) {
    try { g.console.log("[nexHEN] BetterPS5 look: " + text); } catch (e) {}
  }

  function ok(what, extra) {
    if (!done[what])
      log(what + " ok" + (extra ? ", " + extra : ""));
    done[what] = true;
  }

  function copy(from) {
    var out = {};

    for (var k in from)
      out[k] = from[k];

    return out;
  }

  function swap(object, name, make) {
    var original = object && object[name];

    if (typeof original !== "function" || original.betterps5)
      return;

    var changed = make(original);

    changed.betterps5 = true;
    try { object[name] = changed; } catch (e) {}

    if (object[name] !== changed)
      try {
        Object.defineProperty(object, name, {configurable: true, enumerable: true, writable: true, value: changed});
      } catch (e) {}

    if (object[name] === changed)
      ok(name);
    else
      log(name + " could not be replaced");
  }

  function style(s) {
    if (APP === "page") {
      if (s.coverContainer && s.highlightSection) {  // the logo, the description and Play
        cover = s.coverContainer;
        coverInside = copy(cover);
        ok("play button");
      }

      return;
    }

    if (s.experienceTitle && s.focusContainer && s.strandContainer) {
      if (s.container)
        s.container.height = FOCUS;

      if (s.optionsMenuStyle)
        s.optionsMenuStyle.width = s.optionsMenuStyle.height = TILE;

      s.strandContainer.height = FOCUS;
      s.focusContainer.borderRadius = CORNERS * FOCUS / TILE;
      ok("row style");
    }

    if (s.experienceSwitcherWrapper && s.spaceSwitcherWrapper) {
      s.experienceSwitcherWrapper.marginTop = ROW_TOP - BAR;
      ok("row place");
    }

    // Behind our pages only the PS5's own background is left, like in Sony's Settings.
    if (s.homeContainer && Array.isArray(s.homeContainer.transform)) {
      veil = new native.Animated.Value(1);
      s.homeContainer.opacity = veil;
      homeStyle = s.homeContainer;
      ok("veil");
    }

    // Sony puts 65 between the selected tile and the next one. Every tile has a value that says how far it moves aside. Found by ZhiThemes.
    if (s.selected0 && s.position0) {
      var scale = FOCUS / TILE, half = TILE / scale / 2, after = half + 8 * scale;

      Object.keys(s).filter(function (name) { return /^selected\d+$/.test(name); }).forEach(function (name) {
        var moves = s[name].transform.slice(), last = moves.length - 1, aside = moves[last].translateX;

        moves[last] = {translateX: aside.interpolate({inputRange: [-half, 4, after], outputRange: [-half, 4, after + GAP_NEXT - 65], extrapolate: "extend"})};
        s[name].transform = moves;
      });
      ok("gap");
    }
  }

  function styles(exports) {
    native = exports;
    sound = sound || exports.SystemSoundPS;
    swap(exports.StyleSheet, "create", function (create) {
      return function (s) {
        try {
          if (s && typeof s === "object")
            style(s);
        } catch (e) { log("style failed: " + e); }

        return create.apply(this, arguments);
      };
    });
  }

  function rowSize(c) {
    if (done["row size"] || typeof c.EXPERIENCE_SIZE !== "number" || typeof c.SCALED_EXP_SIZE !== "number" ||
        typeof c.MINIMIZED_EXP_MARGIN_TOP !== "number")
      return;

    var tile = c.EXPERIENCE_SIZE, focus = c.SCALED_EXP_SIZE;

    // The game page hangs below the row. It has to stay where it was when the row goes down.
    hubMargin = focus - c.VERTICAL_HEIGHT_CHANGE;
    pageUp = BAR + focus - (ROW_TOP + FOCUS);
    c.EXPERIENCE_SIZE = TILE;
    c.SCALED_EXP_SIZE = FOCUS;
    c.EXPERIENCE_SCALE = FOCUS / TILE;
    c.BORDER_RADIUS = CORNERS;
    c.MINIMIZED_EXP_SCALE = c.MINIMIZED_EXP_SIZE / FOCUS;
    // Pressing Down shrinks the selected tile into the top left corner, counted from the row's place.
    c.MINIMIZED_EXP_MARGIN_TOP -= ROW_TOP - BAR;

    if (c.EXPERIENCE_SIZE === TILE)
      ok("row size", "was " + tile + " and " + focus);
    else
      log("row size could not be changed");
  }

  // The logo, the description and Play: above the tiles.
  function Cover(props) {
    var lifted = !React.useContext(page).isStandaloneMode;  // standalone: opened from a library, without the tiles

    return React.createElement(native.View, {style: lifted ? {transform: [{translateY: -PLAY_UP}]} : null}, props.children);
  }

  // The rows of cards are only for a game opened from a library. The first one is always there, because it loads the trophies.
  function Row(props) {
    var row = React.createElement(props.type, props.inside);

    if (React.useContext(page).isStandaloneMode)
      return row;

    // Down would still go to the emptied row. What has opacity 0 can't be selected.
    return props.first ? React.createElement(native.View, {style: {position: "absolute", left: 0, right: 0, top: 0, opacity: 0}}, row) : null;
  }

  // Sony's own trophies card, taken out of its row. Side shows it.
  function Trophies(props) {
    var id = React.useContext(page).queryParams.titleId;

    React.useEffect(function () {
      cards[id] = props.ready ? props.children : null;

      if (sides[id])
        sides[id]();
    });
    React.useEffect(function () { return function () { delete cards[id]; }; }, []);
    return null;
  }

  // Right of Play: the play time, and under it the trophies when the game has them.
  function Side(props) {
    var id = React.useContext(page).queryParams.titleId, state = React.useState(0), h = React.createElement;

    React.useEffect(function () {
      sides[id] = function () { state[1](function (n) { return n + 1; }); };
      sides[id]();
      return function () { delete sides[id]; };
    }, []);
    return h(native.View, {style: {alignItems: "flex-end", justifyContent: "flex-end"}}, props.children,
      cards[id] ? h(native.View, {style: {marginTop: 24, marginRight: -31}}, cards[id]) : null);  // Sony leaves 31 for the next card
  }

  // Changes an element before it is drawn. Returns [type, props] to put around it, or nothing.
  // The home screen, the game page and the Game Library are separate apps. This is Sony's own way for them to talk.
  function tell(app, what) {
    try {
      Promise.resolve(native.NativeModules.VshNMApplicationMessageRouterModule.Send("betterps5-" + app, "do", what))
        .then(null, function (e) { log("message failed: " + e); });
    } catch (e) {
      log("message failed: " + e);
    }
  }

  function hear(app, act) {
    try {
      native.NativeModules.VshNMApplicationMessageRouterModule.Register("betterps5-" + app, "do");
      native.DeviceEventEmitter.addListener("onMessageVshNMApplicationMessageRouter", function (message) {
        if (message && message.target === "betterps5-" + app && message.data)
          try { act(message.data); } catch (e) { log("answer failed: " + e); }
      });
    } catch (e) {
      log("listening failed: " + e);
    }
  }

  // The tiles' areas, to be able to select one. The same function each time, or React takes it off and puts it back.
  function keep(id) {
    return refs[id] = refs[id] || function (area) { layers[id] = area; };
  }

  // The home button closes our pages, they lie over the home screen. Circle on one of Sony's: the PS5 asks the home screen to come back, and its answer only knows Games.
  function circle() {
    native.DeviceEventEmitter.addListener("urlVshNMApplicationLinkingPS", function (event) {
      if (front && event && /^pshomeui:navigateToHome\?.*bootCondition=psButton\b/.test(event.url))
        show(null);
      else if (event && /^pshomeui:navigateToHome\?.*lastFocusTitleId=NPXS40002\b/.test(event.url) && selected !== "game" && layers[tile])
        layers[tile].focus();
    });
  }

  // What the game page and the library ask of the home screen.
  function act(what) {
    var press = what.step && shoulder[what.step], menu = what.options && menus[tile];

    if (press)
      press({keyEventType: "Down"});

    if (menu)
      menu({keyEventType: "Down"});

    if (what.move)
      place(what.move[0], what.move[1]);

    if (what.bin) {
      bin(what.bin);
      far = true;
    }

    // From an empty library. Another shop that was chosen opens as an app, and then there is no page to come back from.
    if (what.shop) {
      far = !otherShop();
      store();

      if (far)
        stack = [{tab: what.shop}];
    }

    // The game page only knows that the files are gone, not that this kind of app can be on a drive.
    if (what.missing && mounted(what.missing))
      show("missing", what.missing);
    else if (what.missing)
      open("psgm:play?id=" + what.missing);
  }

  function buttons(type, props) {
    if (props.value && typeof props.value === "object" && "isHubFocused" in props.value && "isStandaloneMode" in props.value) {
      page = type._context || page;
      alone = props.value.isStandaloneMode;  // opened from the Game Library, without the home screen around it
    }

    // L1, R1 and Options do on Play what they do on the tile, and "..." is Options: its own menu would open behind the tiles.
    if (props.testID === "hubsdk-content-view" && !alone)
      [["onLKeyDown", {step: "l"}], ["onRKeyDown", {step: "r"}], ["onOptionsKeyDown", {options: true}]].forEach(function (key) {
        props[key[0]] = function (event) {
          if (event && event.keyEventType === "Down")
            tell("home", key[1]);

          return false;
        };
      });

    if (props.testID === "overflow-button" && !alone && typeof props.onPress === "function")
      props.onPress = function () { tell("home", {options: true}); };
  }

  function hubElement(type, props) {
    buttons(type, props);

    if (React && page && cover && props.style === cover) {
      props.style = coverInside;  // Sony hands the same style on to a part inside this one, which must not move again
      ok("play button place");
      return [Cover, {}];
    }

    if (React && page && /^item[1-9]\d*$/.test(props.name || props.testID) && "onHighlight" in props) {
      ok("card rows");
      return [Row, {type: type, inside: props, first: (props.name || props.testID) === "item1"}];
    }

    if (!React || !page || alone)
      return;

    // Sony's page fades out at its top edge, which would cut the raised logos.
    if (props.postEffect && props.postEffect.type === "edgeFade") {
      delete props.postEffect;
      props.style = [props.style, {overflow: "visible"}];
      ok("no edge");
    }

    if (props.testID === "wrapper-friends-tile")
      props.shouldShow = false;  // needs PlayStation Network

    if (props.testID === "wrapper-trophy-tile") {
      ok("trophies");
      return [Trophies, {ready: props.shouldShow && !props.isDataLoading}];
    }

    if (props.name === "posterFocusLayer" && Array.isArray(props.children) && props.children[1] && props.children[1].type !== Side) {
      ok("side");
      props.children = [props.children[0], React.createElement(Side, {key: "betterps5"}, props.children[1])];
    }
  }

  function tileId(children) {
    return [].concat(children).map(function (child) {
      return child && child.props && (child.props.experience ? child.props.experience.id : /^focused-item-/.test(child.props.testID) && child.props.testID.slice(13));
    }).filter(Boolean)[0];
  }

  // The page's links: from above, Up goes on to the top bar and Down to the tiles. From the tiles' Down, Up goes back to the tile.
  function Area(props) {
    var state = React.useState(above), inside = copy(props.inside), links = copy(inside.focusCustomSettings), slide = inside.onHighlight;

    React.useEffect(function () { relink = state[1]; }, []);
    inside.name = PAGE;
    // Sony slides the whole menu up as soon as the page is in use. From above, everything stays where it is.
    inside.onHighlight = function () {
      return above ? undefined : slide && slide.apply(this, arguments);
    };

    if (state[0] && links.upCandidate) {
      links.downCandidate = links.upCandidate;  // Sony's is the selected tile
      links.upCandidate = "space-switcher-" + selected;
      inside.focusCustomSettings = links;
    }

    return React.createElement(props.type, inside);
  }

  // The PS5 reads the links as you enter the page, so they have to be right before that.
  function cameFromAbove(yes) {
    above = yes;

    if (relink)
      relink(yes);
  }

  // Up and Down go between the top bar, Play and the tiles, in the order they are on the screen. Sony has Play below the tiles.
  function directions(props) {
    var links = props.focusCustomSettings, id = props.testID, next = links && copy(links);

    if (/^focused-item-/.test(id))
      ["onUpKeyDown", "onDownKeyDown"].forEach(function (name) {
        var own = props[name], down = name === "onDownKeyDown";

        if (typeof own !== "function" || own.betterps5)
          return;

        props[name] = function () {
          if (down && !LIBRARY.test(id.slice(13)))
            return false;  // only the libraries have something below

          cameFromAbove(!down);
          return own.apply(this, arguments);
        };
        props[name].betterps5 = true;
      });

    if (!next)
      return;

    if (id === "tile-item-focus-layer") {
      var highlight = props.onHighlight;

      if (!highlight || !highlight.betterps5) {
        props.onHighlight = function () {
          tile = tileId(props.children);  // every tile has this layer, you are on this one
          freshen();
          cameFromAbove(false);
          return highlight && highlight.apply(this, arguments);
        };
        props.onHighlight.betterps5 = true;
      }

      var name = tileId(props.children);

      if (name && !props.ref)
        props.ref = keep(name);

      if (LIBRARY.test(name))
        return;

      next.upCandidate = PAGE;
      ok("up to play");
    } else if (props.name === "space-switcher" || props.name === "home-system") {
      var entered = props.onHighlight;

      // Triangle comes here without Up.
      if (!entered || !entered.betterps5) {
        props.onHighlight = function () {
          cameFromAbove(true);
          return entered && entered.apply(this, arguments);
        };
        props.onHighlight.betterps5 = true;
      }

      if (!/^[A-Z]{4}\d{5}$/.test(links.downCandidate) || LIBRARY.test(links.downCandidate))
        return;

      next.downCandidate = PAGE;
      ok("top bar to play");
    } else {
      return;
    }

    props.focusCustomSettings = next;
  }

  // The top bar: Sony's buttons with another name, picture and action. Search needs PlayStation Network.
  function topBar(props) {
    if (!props.iconId || typeof props.onPress !== "function")
      return;

    if (props.title === "BetterPS5") {
      props.title = "Store";
      props.iconId = "cart";
      props.onPress = store;
    } else if (props.testID === "system-search") {
      props.title = "Install from USB";
      props.iconId = "usb_storage";
      props.onPress = function () { show("usb"); usbStart(); };
    } else if (props.testID === "system-settings") {
      sonySettings = props.onPress;
      props.onPress = function () { show("settings"); };
      ok("top bar");
      return [Pages, {}];
    }
  }

  // Another shop that was chosen in our Settings, while it is on the PS5.
  function otherShop() {
    return SHOPS.filter(function (id) { return id === moved.shop && known[id]; })[0];
  }

  function store() {
    if (otherShop())
      return open("psgm:play?id=" + otherShop());

    show("store");
    shopStart();
  }

  // ShadowMount+ runs on the PS5 itself and installs packages. It also knows which apps have their files here.
  function ask(path, body, wait) {
    return request("http://127.0.0.1:10101/api/v1/" + path, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body || {})}, wait);
  }

  // Our own helper downloads and installs for the store. See store/helper.cpp.
  function helper(method, path, body, wait) {
    return request("http://127.0.0.1:10150/" + path, body ? {method: method, body: JSON.stringify(body)} : {method: method}, wait);
  }

  // What our helper does by itself, see store/care.h. null: it isn't running, so there is nothing to switch.
  function caring(path) {
    helper(path ? "POST" : "GET", path || "settings").then(function (now) {
      if (path === "cool?on" && !now.cool)
        now.deaf = true;

      care = now;

      if (redraw)
        redraw();
    }, function (e) { log("settings: " + JSON.stringify(e)); care = null; if (redraw) redraw(); });
  }

  function careLine(what, name, text) {
    return {name: name, on: care[what], text: text, press: function () {
      care[what] = !care[what];
      caring(what + (care[what] ? "?on" : "?off"));
      return {};
    }};
  }

  function request(url, how, wait) {
    return new Promise(function (yes, no) {
      g.setTimeout(function () { no({error: "no answer"}); }, wait || 5000);
      g.fetch(url, how)
        .then(function (answer) {
          return answer.json().then(function (data) {
            data.http = answer.status;
            (answer.ok ? yes : no)(data);
          });
        }).then(null, function (e) { no({error: String(e)}); });
    });
  }

  // An app that a mounter put on the home screen. Its files can be on a drive that isn't connected; an installed game has its picture elsewhere.
  function mounted(id) {
    return !!known[id] && String(known[id].icon0PathWithTs).indexOf("/user/app/" + id + "/") === 0;
  }

  // Everything that starts an app goes through here, in every app of the menu.
  // shortcut: a page opened from the Game Library has no home screen to show our message, so Sony's error stays there.
  function launches() {
    swap((native.NativeModules || {}).VshNMApplicationLinkingPSModule, "OpenURL", function (original) {
      return function (url) {
        var self = this, args = arguments, id = (/^psgm:play\?id=(\w+)$/.exec(url) || [])[1];
        var start = function () { return original.apply(self, args); };

        if (!id || alone || id === anyway || (APP === "home" && !mounted(id))) {
          anyway = null;
          return start();
        }

        return ask("games/info", {title_id: id}, 1500).then(function () { return false; }, function (e) { return e.http === 404; }).then(function (gone) {
          if (!gone)
            return start();

          log("no files for " + id);

          if (APP === "home")
            show("missing", id);
          else
            tell("home", {missing: id});
        });
      };
    });
  }

  function open(link) {
    try {
      Promise.resolve(linking.openURL(link)).then(null, function (e) { log("open failed: " + e); });
    } catch (e) {
      log("open failed: " + e);
    }
  }

  function count(n, what) {
    return n + " " + what + (n === 1 ? "" : "s");
  }

  function size(bytes) {
    return bytes >= 1e9 ? (bytes / 1e9).toFixed(1) + " GB" : Math.max(1, Math.round(bytes / 1e6)) + " MB";
  }

  function usbStep(next) {
    usb = next;

    if (redraw)
      redraw();
  }

  // An install goes on when the page is closed, so look for one first.
  function usbStart() {
    if (handing)
      return usbStep(handing);

    usbStep({step: "looking"});
    ask("games/storage/status").then(function (job) {
      return job.active && job.operation === "install" ? usbWatch() : usbLook();
    }).then(null, function (e) {
      log("installer: " + JSON.stringify(e));
      usbStep({step: "off"});
    });
  }

  // The packages in the main folder of every USB drive and in the folders there. Our helper finds the homebrew and the payloads in the same places.
  // shortcut: not in folders inside those, and only the first 256 things of a folder. Go deeper if people miss packages.
  function usbLook() {
    var found = [], folder = function (path) {
      return ask("packages", {path: path}, 20000).then(function (list) {
        found = found.concat(list.entries.filter(function (entry) { return !entry.directory && /\.pkg$/i.test(entry.name); }));
        return list.entries.filter(function (entry) { return entry.directory && !entry.source_type && !entry.backport; });
      });
    };

    var ours = helper("GET", "usb", null, 30000).then(function (answer) { return answer.found; }, function (e) { log("usb: " + JSON.stringify(e)); return []; });

    return ask("packages", {path: ""}).then(function (list) {
      var drives = list.roots.filter(function (path) { return /^\/mnt\/usb\d$/.test(path); });

      if (!drives.length)
        return usbStep({step: "none"});

      // One after the other, or a slow drive gets everything at once. A folder that can't be read doesn't stop the rest.
      return drives.reduce(function (before, drive) {
        return before.then(function () { return folder(drive); }).then(function (inside) {
          return inside.reduce(function (earlier, one) {
            return earlier.then(function () { return folder(one.path); }).then(null, function () {});
          }, Promise.resolve());
        });
      }, Promise.resolve()).then(function () { return ours; }).then(function (more) {
        var order = ["base", "patch", "dlc", "homebrew", "payload"];

        more.forEach(function (one) {
          found.push({own: one.kind, kind: one.kind, path: one.path, name: one.name, title_name: one.name, title_id: one.id, version: one.version, size_bytes: one.size, icon: one.icon,
                      installed: one.installed, update: one.update, why: one.why, installable: true});
        });
        found.sort(function (a, b) {
          var x = String(a.title_name || a.name), y = String(b.title_name || b.name);

          return order.indexOf(a.kind) - order.indexOf(b.kind) || (x < y ? -1 : x > y ? 1 : 0);
        });
        usbStep({step: found.length ? "list" : "empty", found: found});
      });
    });
  }

  // What "Install everything" takes: each game once, and updates and add-ons only with their game. The installer refuses the others.
  // Homebrew only in its newest version, and no payloads that BetterPS5 wouldn't start anyway.
  // shortcut: the installer takes 32 packages at a time, the rest needs another press.
  function usbNew() {
    var games = {}, newest = {}, own = (usb.found || []).filter(function (one) { return one.own && !one.installed && !one.why; });

    own.forEach(function (one) {
      if (one.title_id && !(newest[one.title_id] && newest[one.title_id].version >= one.version))
        newest[one.title_id] = one;
    });

    (usb.found || []).forEach(function (one) {
      if (!one.own && one.installable && one.kind === "base" && !one.installed && !games[one.title_id])
        games[one.title_id] = one.path;
    });
    return (usb.found || []).filter(function (one) {
      return !one.own && one.installable && (one.kind === "base" ? games[one.title_id] === one.path : one.base_installed || games[one.title_id]);
    }).slice(0, 32).concat(own.filter(function (one) { return !one.title_id || newest[one.title_id] === one; }));
  }

  // handing: how far our helper is with the files it does, null when it isn't at it. missed: what didn't work, done: what did, added: with payloads among them.
  var handing = null, missed = [], done = [], added = false;

  function usbInstall(list) {
    var packages = list.filter(function (one) { return !one.own; });

    missed = [];
    done = [];
    added = false;
    usbOurs(list.filter(function (one) { return one.own; })).then(function (stopped) {
      var open = front === "usb";

      handing = null;

      if (stopped)
        return open && usbStart();
      if (packages.length)
        return usbPackages(packages, open);
      if (open)
        usbStep(done.length ? {step: "done", names: done} : {step: "failed", name: missed[0].name, why: missed[0].why});
    });
  }

  function usbSay(next) {
    handing = next;

    if (front === "usb")
      usbStep(next);
  }

  // One after another. Goes on when the page is closed, and with the next one when one fails.
  // shortcut: when the menu itself starts again meanwhile, the rest has to be chosen again.
  function usbOurs(list) {
    var stopped = false;

    return list.reduce(function (before, one) {
      return before.then(function () {
        if (stopped)
          return;

        var busy = {step: "busy", names: [one.title_name]}, stop = function () { stopped = true; helper("POST", "stop?id=" + one.title_id).then(null, function () {}); };
        var silent = 0, wait = function () {
          return helper("GET", "status").then(function (job) {
            silent = 0;

            if (job.id !== one.title_id && job.waiting.indexOf(one.title_id) < 0)
              return job.ended[one.title_id] ? job.ended[one.title_id].why : "helper";

            usbSay({step: "busy", names: busy.names, part: job.id === one.title_id && job.total ? job.done / job.total : 0, stop: job.step === "adding" ? null : stop});
            return later(1000).then(wait);
          }, function (e) {
            if (++silent === 10)
              throw e;

            return later(1000).then(wait);  // no answer once isn't the end of the install
          });
        };

        usbSay(busy);
        return (one.own === "payload" ? helper("POST", "payload/add", {path: one.path}, 60000).then(function (answer) { return answer.why; }) :
          helper("POST", "usb/install", {path: one.path}, 60000).then(function (answer) { return answer.ok ? wait() : answer.why; })).then(null, function (e) {
          log("usb install: " + JSON.stringify(e));
          return "helper";
        }).then(function (why) {
          if (why === "stopped")
            return;
          if (why)
            return void missed.push({name: one.title_name, why: why});

          done.push(one.title_name);
          added = added || one.own === "payload";

          if (moved.tidy === "on")
            return helper("POST", "usb/wipe", {path: one.path}).then(null, function (e) { log("the file stays: " + JSON.stringify(e)); });
        });
      });
    }, Promise.resolve()).then(function () { return stopped; });
  }

  // open: someone is looking at the page.
  function usbPackages(list, open) {
    var names = done.concat(list.map(function (one) { return one.title_name || one.name; }));

    if (open)
      usbStep({step: "busy", names: names.slice(done.length)});

    // Only a list nobody is working on is emptied, so an install someone started elsewhere goes on.
    (list.length === 1 ? ask("packages/install", {path: list[0].path}, 20000) :
      list.reduce(function (before, one) {
        return before.then(function () { return ask("packages/queue", {action: "add", path: one.path}, 20000); });
      }, ask("packages/queue", {action: "clear", only_if_idle: true})).then(function () { return ask("packages/queue", {action: "start"}, 20000); })
    ).then(function (job) {
      if (moved.tidy === "on" && job.job_id)
        tidy(list, job.job_id);

      if (front === "usb")
        usbWatch(names);
    }, function (e) {
      log("install: " + JSON.stringify(e));

      if (front === "usb")
        usbStep({step: "failed", why: e.error_reason});
    });
  }

  function usbWatch(names) {
    var turn = ++watching;  // only the newest one goes on

    function look() {
      if (turn !== watching)
        return;

      ask("games/storage/status").then(function (job) {
        if (turn !== watching)
          return;

        if (job.active)
          usbStep({step: "busy", job: job, names: names || usb.names});
        else if (job.state === "completed")
          return usbStep({step: "done", job: job, names: names || usb.names});
        else if (job.state === "cancelled")
          return usbLook();
        else
          return usbStep({step: "failed", why: job.result_error_reason, code: job.native_status, name: job.title_name});

        g.setTimeout(look, 1000);
      }).then(null, function () { g.setTimeout(look, 3000); });  // no answer once isn't the end of the install
    }

    look();
  }

  // shortcut: nothing inside a package says that it is homebrew, so its ID and name decide, as in the tabs. Extend the table at the top if one is wrong.
  function typeOf(one) {
    return {patch: "Update", dlc: "Add-on", homebrew: "Homebrew", payload: "Payload"}[one.kind] || (HOMEBREW.test(one.title_id) || tabOf({titleId: one.title_id, titleName: one.title_name}) !== "games" ? "Homebrew" : "Game");
  }

  function usbPage() {
    var ok = [{name: "OK", press: function () { show(null); }}], again = {name: "Look again", press: usbStart}, job = usb.job, all = usbNew();
    var list = [{name: "OK", press: usbStart}], names = usb.names || [], page = {title: "Install from USB", rows: ok};
    var why = {
      game_active: "Close the open game or app first, then try again.",
      storage_busy: "Something else is being installed. Try again when it is done.",
      install_pending: "Something else is being installed. Try again when it is done.",
      scanner_busy: "The PS5 is still looking for games. Try again in a moment.",
      pkg_invalid: "The file is damaged, or it isn't made for this PS5.",
      pkg_base_missing: "Install the game first, then its update or add-on.",
      pkg_already_installed: "It is already installed.",
      pkg_source_changed: "The USB drive was disconnected. Connect it and try again.",
      gone: "The USB drive was disconnected. Connect it and try again.",
      broken: "The file is damaged, or the USB drive was disconnected.",
      space: "There isn't enough space on this PS5.",
      full: "There isn't enough space on this PS5.",
      open: WHY.open,
      exists: "It is already installed.",
      no_tile: "The files are on the PS5, but the app isn't on the home screen yet. It may still show up in a few minutes.",
      busy: "Something else is using it. Try again in a minute.",
      helper: "BetterPS5's helper didn't answer. Try again in a minute."
    };
    var lost = missed.length ? "\n\nCouldn't install " + missed.map(function (one) { return one.name; }).join(", ") + ".\n" + (why[missed[0].why] || "") : "";

    if (usb.step === "looking") {
      page.text = "Looking for games, homebrew and payloads...";
    } else if (usb.step === "off") {
      page.text = "BetterPS5 can't reach ShadowMount+, which does the installing.\nRestart the PS5 and load BetterPS5 again.";
    } else if (usb.step === "none") {
      page.text = "Connect a USB drive with games, homebrew or payloads on it.\nIt has to be formatted as exFAT or FAT32.";
      page.rows = [again].concat(ok);
    } else if (usb.step === "empty") {
      page.text = "There is nothing to install on this drive.\nPut .pkg, .zip or .elf files in the main folder of the drive, or in a folder there.";
      page.rows = [again].concat(ok);
    } else if (usb.step === "busy") {
      page.text = "Installing " + (job && job.title_name || names[0] || "") + (job && job.queue_total > 1 ? "\n" + Math.min(job.queue_completed + 1, job.queue_total) + " of " + job.queue_total : "") +
        "\n\nKeep the drive connected. You can close this page, it goes on.";
      page.bar = job ? job.progress_percent / 100 : usb.part || 0;
      page.rows = [{name: "Close", press: function () { show(null); }}];

      if (usb.stop)
        page.rows.push({name: "Stop", press: usb.stop});

      if (job && job.cancellable && !job.cancel_requested)
        page.rows.push({name: "Stop", press: function () { ask("games/storage/cancel", {job_id: job.job_id}).then(null, function (e) { log("stop: " + JSON.stringify(e)); }); }});
    } else if (usb.step === "done") {
      page.text = names.length > 1 ? (missed.length ? "" : "All ") + names.length + " files are installed." : (names[0] || job && job.title_name || "It") + " is installed.";

      if (moved.tidy === "on")
        page.text += names.length > 1 ? "\nTheir files are deleted from the drive." : "\nIts file is deleted from the drive.";

      page.text += (added ? "\n\nYou start payloads in Settings, under Store and Installing." : "") + lost;
      page.rows = list;
    } else if (usb.step === "failed") {
      page.text = "Couldn't install " + (usb.name || "this") + ".\n" + (why[usb.why] || "The PS5 refused the file. It may be damaged or only partly copied, or there isn't enough space.") +
        (usb.code ? "\n\nError 0x" + (usb.code >>> 0).toString(16).toUpperCase() : "");
      page.rows = list;
    } else {
      page.rows = (all.length > 1 ? [{icon: "download", name: "Install everything", text: "Payloads are only added. You start them in Settings.",
        right: all.length + " files, " + size(all.reduce(function (sum, one) { return sum + one.size_bytes; }, 0)), press: function () { usbInstall(all); }}] : [])
        .concat(usb.found.map(function (one) {
          var needs = /^(patch|dlc)$/.test(one.kind) && !one.base_installed, off = !one.installable || one.installed || one.why;
          var twin = one.version && usb.found.some(function (other) { return other !== one && other.title_name === one.title_name && other.kind === one.kind; });

          return {key: one.path, name: one.title_name || one.name,
            text: moved.filenames === "on" ? one.path.replace(/^\/mnt\/usb\d\//, "") : undefined,
            mark: one.own === "payload" ? one.name.charAt(0).toUpperCase() : undefined,
            label: one.installable && typeOf(one),
            image: one.icon || one.has_icon &&  "http://127.0.0.1:10101/api/v1/packages/icon?path=" + encodeURIComponent(one.path) + "&v=" + encodeURIComponent(one.icon_revision || "") || "none",
            right: (twin ? "Version " + one.version + ", " : "") + (!one.installable ? "Damaged or not supported" : one.installed ? (one.own === "payload" ? "Added" : "Installed") : one.why ? (one.why === "menu" || one.why === "loader" ? "Clashes with BetterPS5" : "Part of BetterPS5") :
              needs ? "Needs the game first" : (one.update ? "Update, " : "") + size(one.size_bytes)),
            press: function () { if (!off && !needs) usbInstall([one]); }};
        }));
    }

    return page;
  }

  // ---- The store ----
  // The list and all installing come from store/helper.cpp.
  var SHADE = "file:///user/data/BetterPS5/assets/shade.png", DIM = "rgba(255,255,255,0.72)", MARGIN = 96, WIDE = 1728, GAP = 22;
  var SHOP_TABS = {discover: "Discover", games: "Games", media: "Media", emulators: "Emulators", tools: "Tools", mine: "My apps"};
  var FILTERS = {games: "Genre", media: "Type", emulators: "Console", tools: "Type"};  // what a tab is filtered by. The choices are the tags in the list, so a new one needs no new BetterPS5
  var SORTS = ["Most popular", "Newest", "A to Z"];
  // shop.step: looking, off or open. shop.job: the helper's status: what it does now, what waits and how the others ended.
  // shop.before: how they had ended when the store was opened, which is no news anymore.
  // stack: the pages you came through, the last one is on the screen. at: the tile you were on there.
  var stack = [{tab: "discover"}], filters = {}, sorting = 0, aimed = null, hearing = {aim: [], job: [], deep: [], low: []}, frames = [];  // frames: the pictures on an app's page, for L1 and R1

  // shop.others: apps on this PS5 that aren't from the store, see store/pages.h.
  function appOf(id) {
    return shop.apps.concat(shop.others || []).filter(function (app) { return app.id === id; })[0];
  }

  function here() {
    return stack[stack.length - 1];
  }

  // Only the parts that listen are drawn again, not the whole store with all its tiles.
  function tellShop(what) {
    hearing[what].slice().forEach(function (draw) { draw(); });
  }

  // value: what it is drawn from, if that is all. Then only a change draws it again: in All apps every step drew 300 tiles, and the PS5 went on for half a second after you let go.
  function useShop(what, value) {
    var state = React.useState(value ? value() : 0);

    React.useEffect(function () {
      var draw = function () { state[1](value || function (n) { return n + 1; }); };

      hearing[what].push(draw);
      return function () { hearing[what] = hearing[what].filter(function (one) { return one !== draw; }); };
    }, []);

    return state[0];
  }

  function shopStep(next) {
    shop = next;

    if (redraw)
      redraw();
  }

  // An install goes on when the store is closed, so look for one first.
  function shopStart() {
    var visit = watching;

    stack = [{tab: "discover"}];
    filters = {};
    aimed = null;
    shopStep({step: "looking", apps: []});
    Promise.all([helper("GET", "open"), helper("GET", "status")]).then(function (answers) {
      if (visit !== watching)
        return;

      var list = answers[0], apps = list.apps;
      var listed = function (id) { return apps.some(function (app) { return app.id === id; }); };

      shopStep({step: "open", apps: apps, others: [], free: list.free, ask: listed(list.ask) ? list.ask : null, before: answers[1].ended || {},
                ideas: (list.ideas || []).map(function (idea) { return {name: idea.name, text: idea.text, apps: idea.apps.filter(listed)}; }).filter(function (idea) { return idea.apps.length; })});

      shopOthers(list.others || []);

      if (answers[1].step !== "idle")
        shopWatch();

      pageCheck();
    }).then(null, function (e) {
      log("store: " + (e && e.stack || JSON.stringify(e)));

      if (visit === watching)
        shopStep({step: "off", apps: []});
    });
  }

  // what: install (also updates), back, remove or stop. The helper does them one after another.
  function shopAsk(what, app) {
    if (what !== "stop")
      delete shop.before[app.id];

    return helper("POST", what + "?id=" + app.id).then(shopWatch, function (e) {
      log("store " + what + ": " + JSON.stringify(e));
      shopStep({step: "off", apps: []});
    });
  }

  function shopWatch() {
    var visit = ++watching, silent = 0;

    function look() {
      if (visit !== watching)
        return;

      helper("GET", "status").then(function (job) {
        if (visit !== watching)
          return;

        var sum = function (one) { return one ? JSON.stringify([one.step, one.id, one.waiting, one.ended]) : ""; };
        var same = sum(shop.job) === sum(job), ended = JSON.stringify(job.ended) !== JSON.stringify(shop.job && shop.job.ended);

        silent = 0;
        shop.job = job;

        if (same)
          tellShop("job");
        else
          redraw();

        if (ended)
          shopAgain(visit);
        if (job.step !== "idle")
          g.setTimeout(look, 500);
      }).then(null, function () {
        if (++silent < 10)
          g.setTimeout(look, 1000);
        else if (visit === watching)
          shopStep({step: "off", apps: []});
      });
    }

    look();
  }

  // Something was installed, updated or removed. The apps stay the same objects, the page is made of them.
  function shopAgain(visit) {
    var asked = helper("GET", "apps").then(function (list) {
      if (visit !== watching)
        return;

      shop.free = list.free;
      list.apps.forEach(function (one) {
        var app = appOf(one.id);

        if (app) {
          app.installed = one.installed;
          app.ours = one.ours;
          app.update = one.update;
          app.back = one.back;
          app.gone_back = one.gone_back;
        }
      });
      shopOthers(list.others || []);
      redraw();
    }).then(null, function (e) { log("store list: " + (e && e.stack || JSON.stringify(e))); });

    if (shop.job && Object.keys(shop.job.ended).some(function (id) { return shop.job.ended[id].why === "no_tile"; }))  // the mounter knows whether it is stuck
      ask("scan", {}).then(function (scan) { shop.stuck = scan.scan_deferred; redraw(); }, function () {});

    return asked;
  }

  // A game someone copied to this PS5 is no homebrew, so it isn't shown.
  // shortcut: an app with an ID like a game's isn't either, unless our table of names (at the top) knows it. Add more there if people miss one.
  function shopOthers(list) {
    list.forEach(function (one) {
      var app = shop.others.filter(function (app) { return app.id === one.id; })[0];

      if (!HOMEBREW.test(one.id) && tabOf({titleId: one.id, titleName: one.name}, sonyMedia[one.id]) === "games")
        return;
      if (!app)
        shop.others.push(app = {other: true, shots: [], tags: []});

      for (var k in one)
        app[k] = one[k];

      app.text = app.page ? "Updates come from github.com/" + app.page : "Not from this store";
    });
  }

  // ---- Updates from an app's own GitHub page ----
  // We ask GitHub from here and not from the helper: here the PS5 refuses a server that only says it is GitHub, in the helper it can't.
  var GITHUB = "https://api.github.com/";

  function github(path) {
    return request(GITHUB + path, {headers: {Accept: "application/vnd.github+json"}}, 15000);
  }

  function noGithub(e) {
    log("github: " + JSON.stringify(e).slice(0, 200));
    return e.http === 404 ? "There is no such page on GitHub." : e.http === 403 || e.http === 429 ? "GitHub doesn't answer this PS5 for now. Try again in an hour." :
      "Couldn't reach GitHub. Check your internet connection and try again.";
  }

  // The files of a release that can be for the PS5. Without GitHub's checksum we can't check the download.
  function zips(release, app) {
    var all = (release.assets || []).filter(function (one) { return /\.zip$/i.test(one.name) && /^sha256:[0-9a-f]{64}$/.test(one.digest) && one.size > 0; });

    // The narrowest choice that leaves something.
    return [function (one) { return !/src|source|android|ios|linux|windows|win(32|64)|mac(os)?[^a-z]|switch|ps4/i.test(one.name); }, function (one) { return /ps5|[A-Z]{4}\d{5}/i.test(one.name); }, function (one) { return one.name.indexOf(app.id) >= 0; }].reduce(function (left, fits) {
      var some = left.filter(fits);
      return some.length ? some : left;
    }, all);
  }

  function shape(name) {
    return name.replace(/\d+/g, "#");
  }

  // Release notes as plain text, without the marks that make them pretty on GitHub.
  function noteText(text) {
    text = String(text || "").replace(/\r/g, "").replace(/```[^]*?```/g, "").replace(/<[^>]*>/g, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/^[ \t]*(#+|>)[ \t]*/gm, "").replace(/^[ \t]*[*+][ \t]+/gm, "- ").replace(/\*\*|`/g, "").replace(/\n\s*\n/g, "\n").trim();
    return text.length > 600 ? text.slice(0, 600).replace(/\s+\S*$/, "") + "..." : text;
  }

  // The newest release with something for the PS5, and the one before it. Test versions only count when a page has nothing else.
  // pick: what the file was called last time, without its numbers. name: the file someone chose.
  // Gives null when there is none, {files} when we can't tell which one it is, or what the helper keeps.
  function releaseOf(list, app, pick, name) {
    var good = list.filter(function (one) { return !one.draft && zips(one, app).length; }), done = good.filter(function (one) { return !one.prerelease; }), all = done.length ? done : good;

    function file(release, name) {
      var files = zips(release, app), same = files.filter(function (one) { return name ? one.name === name : shape(one.name) === pick; }), one = same.length === 1 ? same[0] : files.length === 1 ? files[0] : null;

      return one && {tag: release.tag_name, news: noteText(release.body), url: one.browser_download_url, sha256: one.digest.slice(7), size: one.size, name: one.name, test: release.prerelease};
    }

    if (!all.length)
      return null;

    var newest = file(all[0], name), older;

    if (!newest)
      return {files: zips(all[0], app)};

    pick = shape(newest.name);
    older = all[1] && file(all[1]);

    // The address has the page's real name, also when someone typed it differently or it moved.
    return {page: (/^https:\/\/[^/]+\/([^/]+\/[^/]+)\/releases\/download\//.exec(newest.url) || [])[1], pick: pick, newest: newest, older: older && older.sha256 !== newest.sha256 ? older : undefined};
  }

  // Once a day, when the store is opened. One after another, and quiet when GitHub can't be reached.
  function pageCheck() {
    var visit = shop, due = shop.others.filter(function (app) { return app.page && Math.abs(Date.now() / 1000 - app.checked) > 86400; });

    if (due.length)
      due.reduce(function (before, app) {
        return before.then(function () {
          return shop !== visit ? null : github("repos/" + app.page + "/releases?per_page=10").then(function (list) {
            var found = releaseOf(list, app, app.pick);

            app.lost = !found || !found.newest;
            return app.lost ? null : helper("POST", "page?id=" + app.id, found);
          }).then(null, function (e) { noGithub(e); app.lost = e.http === 404; });
        });
      }, Promise.resolve()).then(function () {
        if (shop === visit)
          shopAgain(watching);
      });
  }

  function pageDraw() {
    if (redraw)
      redraw();
  }

  // Looks for an app's page by its name. It never chooses one by itself.
  function pageFind(app) {
    var page = {app: app.id, find: true, hits: null};

    shopGo(page);

    github("search/repositories?per_page=6&q=" + encodeURIComponent(app.name + " ps5")).then(function (found) {
      page.hits = found.items.map(function (one) { return {page: one.full_name, text: one.description || ""}; });
    }).then(null, function (e) { page.hits = []; page.off = noGithub(e); }).then(function () {
      if (!page.text) {  // else someone is typing
        page.ready = true;
        page.at = undefined;
      }

      pageDraw();
    });
  }

  function pageLook(app, name) {
    var page = {app: app.id, look: name, step: "asking"};

    shopGo(page);
    github("repos/" + name + "/releases?per_page=10").then(function (list) {
      page.list = list;
      pagePick(app, page);
    }).then(null, function (e) { page.step = "none"; page.says = noGithub(e); pageDraw(); });
  }

  // name: the file someone chose.
  function pagePick(app, page, name) {
    var found = releaseOf(page.list, app, null, name);

    page.found = found;
    page.at = undefined;
    page.step = !found ? "none" : found.files ? "files" : "sure";
    page.says = "It has no .zip for the PS5 in its newest releases, so BetterPS5 can't update the app from there.";
    pageDraw();
  }

  // what: "page" saves what was found, "nopage" forgets it. Then back to the app.
  function pageSave(app, what, found) {
    helper("POST", what + "?id=" + app.id, found).then(function (said) {
      if (said.why)
        throw said;

      stack = stack.filter(function (page) { return !page.find && !page.look && !page.from; });
      app.lost = false;
      return shopAgain(watching);
    }).then(null, function (e) {
      log("store " + what + ": " + JSON.stringify(e));
      shopGo({app: app.id, look: app.page || "", step: "none", says: "BetterPS5 couldn't save that. Try again later."});
    });
  }

  // The download was another app, and they want it.
  function pageAccept(app, id) {
    helper("POST", "accept?id=" + app.id).then(function (said) {
      if (said.why)
        throw said;

      return shopAgain(watching);
    }).then(function () {
      stack.pop();

      if (appOf(id))
        stack[stack.length - 1] = {app: id, at: "go"};

      delete shop.before[id];
      shopWatch();
    }).then(null, function (e) {
      log("store accept: " + JSON.stringify(e));
      shopBack();
    });
  }

  function shopWorking() {
    return !!shop.job && shop.job.step !== "idle";
  }

  function shopBusy(app) {
    return shopWorking() && shop.job.id === app.id;
  }

  function shopWaits(app) {
    return !!shop.job && shop.job.waiting.indexOf(app.id) >= 0;
  }

  // In a word or two, under its picture.
  function shopIs(app) {
    return shopOther(app) ? "Needs your answer" : app.other && app.installed && !app.page && !shopBusy(app) ? "Not from this store" : shopBusy(app) ? {remove: "Removing", update: "Updating", back: "Going back"}[shop.job.kind] || "Installing" : shopWaits(app) ? "Waiting" :
      app.update ? "Update available" : app.installed ? "Installed" : "";
  }

  // One bar for all of it: the download takes about two thirds of the time.
  function shopPart(job) {
    return Math.min(1, {downloading: 0.65 * job.done / (job.total || 1), checking: 0.65, unpacking: 0.65 + 0.3 * job.done / (job.total || 1), adding: 0.95}[job.step] || 0);
  }

  function shopSays(job) {
    return job.step === "downloading" ? "Downloading, " + size(job.done) + " of " + size(job.total) :
      {checking: "Checking the file", unpacking: {update: "Updating", back: "Going back"}[job.kind] || "Installing",
        adding: {update: "Putting the new version in place", back: "Putting the older version in place"}[job.kind] || "Adding it to the home screen",
        removing: "Removing it from the PS5"}[job.step] || "";
  }

  // The other app that was in the download of its page, as long as nobody answered.
  function shopOther(app) {
    var end = app.other && app.update && shop.job && !shopBusy(app) && !shopWaits(app) && shop.job.ended[app.id];

    return end && end.why === "other" && JSON.stringify(end) !== JSON.stringify(shop.before[app.id]) ? end.other : null;
  }

  // What went wrong with this app, or what it waits for. Empty when there is nothing to say.
  function shopTrouble(app) {
    var end = shop.job && !shopBusy(app) && shop.job.ended[app.id], first = shop.job && appOf(shop.job.id);

    if (app.lost)
      return "BetterPS5 can't tell which file on its GitHub page is for the PS5. Choose GitHub page to pick another.";

    if (shopWaits(app))
      return first ? "Waiting for " + first.name + "." : "Waiting.";
    if (!end || JSON.stringify(end) === JSON.stringify(shop.before[app.id]))
      return "";
    if (end.why === "other")
      return app.update ? "The new version has another app ID. Nothing is changed yet." : "";
    if (!end.why)
      return {remove: "Removed.", update: "Updated to version " + app.version + ".", back: "You have version " + (app.older || {}).version + " again."}[end.kind] ||
        "Installed. You can find it on the home screen, under " + TITLES[tabOf(known[app.id] || {titleId: app.id, titleName: app.name}, sonyMedia[app.id])] + ".";
    if (end.why === "stopped")
      return {update: "Stopped. You still have the old version.", back: "Stopped. You still have the newer version."}[end.kind] || "Stopped. Nothing was installed.";
    if (end.why === "no_tile")
      return "It is downloaded, but the PS5 hasn't added it yet. " +
        (shop.stuck ? "Restart the PS5 and load BetterPS5 again to finish." : "It should appear on the home screen soon. If it doesn't, restart the PS5.");

    return ({remove: "Couldn't remove it. ", update: "Couldn't update it, you still have the old version. ", back: "Couldn't go back, you still have the newer version. "}[end.kind] || "Couldn't install it. ") + ({
      network: "The download was cut off. Check your internet connection and try again, it goes on where it stopped.",
      changed: (app.other ? "The file isn't the one GitHub described" : "The file isn't the one on our list") + ", so BetterPS5 didn't install it. Try again later.",
      broken: app.other ? "The file is damaged, or there is no app for the PS5 in it." : "The file is damaged. Try again.",
      space: "There isn't enough space on the PS5. Delete something you don't need and try again.",
      exists: "It is already on this PS5. Restart the PS5 if you can't see it.",
      open: "It is open. Close it and try again.",
      busy: "The PS5 is busy with something else. Try again in a moment.",
      elsewhere: "It isn't on the PS5's own storage."
    }[end.why] || "Restart the PS5 and load BetterPS5 again.");
  }

  function shopAction(app) {
    if (shopBusy(app))
      return /^(downloading|checking|unpacking)$/.test(shop.job.step) ? "Stop" : shopIs(app);  // else it is too late to stop

    return shopWaits(app) ? "Cancel" : shopOther(app) ? "Continue" : app.update ? "Update" : app.installed ? "Open" : "Install";
  }

  function shopOpen(app) {
    show(null);
    open("psgm:play?id=" + app.id);
  }

  function shopAct(app) {
    var action = shopAction(app);

    if (action === "Open")
      shopOpen(app);
    else if (action === "Continue")
      shopGo({app: app.id, other: shopOther(app)});
    else if (action === "Stop" || action === "Cancel")
      shopAsk("stop", app);
    else if (action === "Install" || action === "Update")
      shopAsk("install", app);
  }

  // Every word has to be in there somewhere. Names come first.
  function shopFind(text) {
    var asked = text.toLowerCase().split(/\s+/).filter(Boolean);

    return shopSort(shop.apps.filter(function (app) {
      var all = [app.name, app.text, app.by, SHOP_TABS[app.tab]].concat(app.tags).join(" ").toLowerCase();

      return asked.every(function (word) { return all.indexOf(word) >= 0; });
    }), 0).sort(function (a, b) {
      var named = function (app) { return asked.length && app.name.toLowerCase().indexOf(asked[0]) >= 0 ? 0 : 1; };

      return named(a) - named(b);
    });
  }

  function shopGo(next) {
    aimed = null;
    stack.push(next);
    redraw();
  }

  function shopTab(tab) {
    stack = [{tab: tab}];
    aimed = null;
    redraw();
  }

  // L1 and R1: the next tab, or on an app's page the next picture.
  function shopTurn(by) {
    var names = Object.keys(SHOP_TABS), page = here(), app = page.app && !page.sure && !page.back && appOf(page.app), full = typeof page.shot === "number", to;

    if (shop.step !== "open" || page.menu)
      return;
    if (stack.length === 1)
      return shopTab(names[(names.indexOf(page.tab) + by + names.length) % names.length]);
    if (!app)
      return;

    to = (full ? page.shot : /^x\d/.test(sight.now) ? +sight.now.slice(1) : -1) + by;

    if (to < 0 || to >= app.shots.length)
      return;
    if (!full)
      return frames[to].current && frames[to].current.focus();

    page.at = "x" + to;  // Circle goes back to the picture you saw last
    page.shot = to;
    glide("full", -1920 * to);
    redraw();
  }

  function shopBack() {
    if (here().menu || typeof here().shot === "number")
      here().menu = here().shot = null;
    else if (stack.length > 1)
      stack.pop();
    else
      return show(null);

    aimed = null;
    redraw();
  }

  // by: a place in SORTS.
  function shopSort(list, by) {
    return list.slice().sort(function (a, b) {
      return by === 0 ? (b.popular || 0) - (a.popular || 0) : by === 1 ? (a.released < b.released ? 1 : a.released > b.released ? -1 : 0) :
        a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1;
    });
  }

  // Sony's icons are 128 wide, and get rough edges when they are drawn much smaller. Twice the size is sharp on a 4K TV too.
  function icon(name, size, more) {
    var source = copy((native.IconPS.getImageProps({iconId: name}) || {}).source), style = copy(more || {});

    source.resize = {width: 2 * size, height: 2 * size};
    style.width = style.height = size;
    style.tintColor = style.tintColor || "#ffffff";
    return React.createElement(native.Image, {source: source, style: style});
  }

  function words(text, fontSize, more, lines) {
    var style = {fontSize: fontSize, lineHeight: Math.round(fontSize * 1.4), color: "#ffffff"};

    for (var k in more)
      style[k] = more[k];

    return React.createElement(native.Text, lines ? {style: style, numberOfLines: lines} : {style: style}, text);
  }

  // Sony's ScrollView first creeps a bit per press and only then goes to the next tile, and it can be selected itself.
  // With scrollEnabled off it ignores scrollTo too. So we use none, and slide the page to the tile you are on.
  // Nothing cuts off what is outside its box either, so rows that went past the top fade out.
  // Not to 0: the PS5 doesn't select what is fully invisible, and Up would skip those rows.
  // sight: where everything is on the page in front. moves: how far the page ("") and its rows are slid, and "~row" how visible one is.
  var sight = {rows: {}, spots: {}, moves: {}};

  function gliding(name, from) {
    var move = sight.moves[name] = sight.moves[name] || {to: from || 0, value: new native.Animated.Value(from || 0)};

    return move.value;
  }

  function glide(name, to, still) {
    var move = sight.moves[name];

    if (!move || move.to === to)
      return;

    move.to = to;

    if (still)
      move.value.setValue(to);
    else
      native.Animated.timing(move.value, {toValue: to, duration: 200, useNativeDriver: true}).start();
  }

  // sight.lift: in the lower part of Discover (the ideas and all apps) its top goes away, and the page gets that much higher.
  // page.deep: how many of those parts there are so far. More come while you scroll, or the PS5 would load every picture at once.
  function reveal(at, still) {
    var spot = sight.spots[at], rows = sight.rows, row = spot && rows[spot.row], lane = spot && sight.moves[spot.row], to = 0, page = here(), low = sight.lift && spot && /^(?:idea|line)(\d+)/.exec(spot.row), lift = low ? sight.lift : 0;

    sight.now = at;

    if (spot && !row)
      return;  // comes again when its place is known

    if (lane)
      glide(spot.row, Math.min(0, Math.max(MARGIN - spot.x, Math.min(lane.to, 1920 - MARGIN - spot.x - spot.width))), still);

    // As little as possible, but always to the top of a row.
    if (row)
      to = Object.keys(rows).map(function (name) { return rows[name].y; }).filter(function (y) { return y <= row.y && row.y + row.height - y <= sight.height + lift; })
        .concat(row.y).sort(function (a, b) { return a - b; })[0];

    glide("", -to - lift, still);
    glide("say", lift ? 0 : 1, still);

    if (!sight.low !== !low) {
      sight.low = !!low;
      tellShop("low");
    }

    if (low && spot.row.indexOf("idea") === 0 && +low[1] + 3 > page.deep) {
      page.deep = +low[1] + 3;
      tellShop("deep");
    }

    if (spot && /^line/.test(spot.row) && +spot.row.slice(4) + 5 > (page.seen || 4)) {
      page.seen = +spot.row.slice(4) + 5;
      tellShop("deep");
    }

    Object.keys(rows).forEach(function (name) { glide("~" + name, rows[name].y < to ? 0.02 : 1, still); });
  }

  // Tells where a row is (no `at`), or a tile in its row.
  function placed(row, at) {
    var mine = sight;

    return function (event) {
      if (at)
        mine.spots[at] = copy(event.nativeEvent.layout);
      else
        mine.rows[row] = event.nativeEvent.layout;

      if (at)
        mine.spots[at].row = row;
      if (mine === sight && mine.now !== undefined && (at === mine.now || (mine.spots[mine.now] || {}).row === row))
        reveal(mine.now, true);
    };
  }

  // Something you can select. The page starts on the one it was left on, which needs a layer around it to be found again.
  // aim: what the top of Discover shows while you are on it, and what Square installs.
  // layer: a second ref to it. left, right: what those do on it, when it isn't just the next one.
  function Pick(props) {
    var h = React.createElement, page = here(), inside = h(native.View, {focusable: true, style: props.style, accessibilityLabel: props.label, onLeftKeyDown: props.left, onRightKeyDown: props.right, onPress: props.onPress, onFocus: function () {
      page.at = props.at;
      aimed = props.aim || null;
      reveal(props.at);
      tellShop("aim");
    }}, props.children);

    return props.start || props.layer ? h(native.FocusLayerPS, {ref: function (layer) {
      if (props.start)
        props.start.current = layer;
      if (props.layer)
        props.layer.current = layer;
    }}, inside) : inside;
  }

  function Badge(props) {
    var name = shopBusy(props.app) || shopWaits(props.app) ? "download" : props.app.installed ? "done_checked" : null;

    return name ? React.createElement(native.View, {style: {position: "absolute", right: 10, top: 10, width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(15,16,21,0.9)", alignItems: "center", justifyContent: "center"}},
      icon(name, 28)) : null;
  }

  function Hint(props) {
    var h = React.createElement;

    return h(native.View, {style: {flexDirection: "row", alignItems: "center", marginRight: 44}},
      icon(props.icon, 44, {marginRight: 14}), words(props.text, 30));
  }

  function Bar(props) {
    var h = React.createElement;

    useShop("job");
    return shopWorking() ? h(native.View, {style: props.style}, words(shopSays(shop.job), 24, {color: DIM, marginBottom: 12}),
      h(native.View, {style: {width: props.width, height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.16)"}},
        h(native.View, {style: {width: props.width * shopPart(shop.job), height: 8, borderRadius: 4, backgroundColor: "#ffffff"}}))) : null;
  }

  // How far the install is, at the top right.
  function Percent() {
    useShop("job");

    var job = shop.job || {waiting: []};

    return words((job.kind === "remove" ? "Removing" : Math.round(100 * shopPart(job)) + "%") + (job.waiting.length ? ", " + job.waiting.length + " more" : ""), 27, {marginLeft: 10});
  }

  // The art of the app you are on, over our own background.
  function Art(props) {
    var h = React.createElement, box = {position: "absolute", left: 0, top: 0, width: 1920, height: 1080};

    useShop("aim");

    var app = props.app || (!sight.low && aimed);

    return app && app.art ? h(native.View, {style: box, pointerEvents: "none"},
      h(native.Image, {key: app.id, source: {uri: app.art}, resizeMode: "cover", style: box}),
      h(native.Image, {source: {uri: SHADE}, resizeMode: "stretch", style: box})) : null;
  }

  function facts(app) {
    return (app.players ? ["Players: " + app.players] : []).concat(size(app.size), shopIs(app) || []);
  }

  // The top of Discover: the name, the sentence and the facts of the tile you are on.
  function Say() {
    var h = React.createElement;

    useShop("aim");

    // The box always stays: a new one starts as visible as the first one did, and then the name shines through between the tiles further down.
    var box = {style: {position: "absolute", left: MARGIN, top: 136, width: 1100, opacity: gliding("say", sight.low ? 0 : 1)}};

    if (!aimed || aimed.apps)
      return h(native.Animated.View, box);  // an idea says it all itself

    var text = aimed.text.split(/ (?=Needs )/);  // in one line the end would be cut off, so what it needs goes next to the size

    return h(native.Animated.View, box,
      words(aimed.name, 54, {}, 1), words(text[0], 30, {marginTop: 8, marginBottom: 14}, 1),
      shopBusy(aimed) ? h(Bar, {width: 760}) :
        h(native.View, {style: {flexDirection: "row"}}, facts(aimed).concat(text.slice(1)).map(function (fact) { return h(native.View, {key: fact, style: {marginRight: 44}}, words(fact, 24, {color: DIM})); })),
      h(native.View, {style: {position: "absolute", left: 0, top: 200, flexDirection: "row"}}, h(Hint, {icon: "controller_key_face_cross", text: aimed.cross || "See more"}),
        h(Hint, {icon: "controller_key_face_square", text: shopAction(aimed)})));
  }

  // A button in the top bar. In the lower part of Discover it can't be selected: it is closer than the row above, which is off the screen.
  function Top(props) {
    var own = copy(props);

    useShop("low");
    own.focusable = !sight.low;
    return React.createElement(native.View, own, props.children);
  }

  // A part of Discover, or a row of a long list, that comes when you get near it. All 44 rows of All apps at once took the PS5 0.6 s.
  function Later(props) {
    return useShop("deep", props.near) ? props.make() : null;
  }

  // The icon of a tile. In a long list it comes when you are near its row (page.seen), or the PS5 loads a hundred at once and the ones you see come last.
  function Icon(props) {
    var near = useShop("deep", function () { return props.line < (here().seen || 4); }), style = {width: 228, height: 228, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.06)"};

    return near ? React.createElement(native.Image, {source: {uri: props.app.icon}, style: style}) : React.createElement(native.View, {style: style});
  }

  // A list that opens below its button. Only Circle or a choice leaves it.
  // Every line names its neighbour, or the PS5 could go to a tile behind the list.
  function Choices(props) {
    var h = React.createElement, lines = React.useRef([]), list = props.list, box = React.useRef(null);
    var seen = (list.length < 12 ? list.length : 10.8) * 68;  // the part of a line at the end shows that there is more
    var chosen = Math.max(0, list.map(function (one) { return one.on; }).indexOf(true));

    function go(i) {
      return function (event) {
        if ((!event || event.keyEventType === "Down") && lines.current[i] && typeof lines.current[i].focus === "function") {
          lines.current[i].focus();
          follow(box.current, i, list.length, 68, seen);
        }

        return false;
      };
    }

    React.useEffect(function () {
      aimed = null;

      go(chosen)();
    }, []);

    return h(native.View, {style: {position: "absolute", left: 0, top: 0, width: 1920, height: 1080, backgroundColor: "rgba(0,0,0,0.35)"}},
      h(native.View, {style: {position: "absolute", left: props.right ? 1920 - MARGIN - 480 : MARGIN, top: 246, width: 480, borderRadius: 20, padding: 12, backgroundColor: "#20262b"}},
        // Only now that it is drawn it can scroll to the chosen one.
        h(native.ScrollView, {ref: box, focusable: false, style: {height: seen}, onLayout: function () { follow(box.current, chosen, list.length, 68, seen); }}, list.map(function (one, i) {
        return h(native.FocusLayerPS, {key: one.text, ref: function (layer) { lines.current[i] = layer; }},
          h(native.View, {focusable: true, accessibilityLabel: one.text, onPress: one.press, onLeftKeyDown: go(-1), onRightKeyDown: go(-1), onUpKeyDown: go(i - 1), onDownKeyDown: go(i + 1),
            style: {flexDirection: "row", alignItems: "center", height: 68, borderRadius: 12, paddingLeft: 18, paddingRight: 18}},
            h(native.View, {style: {width: 46}}, one.on ? icon("done_checked", 32) : null),
            h(native.View, {style: {flex: 1}}, words(one.text, 27, {}, 1)), one.number ? words(String(one.number), 24, {color: DIM}) : null));
      }))));
  }

  function Shop() {
    var h = React.createElement, start = React.useRef(null), page = here(), app = page.app && appOf(page.app);
    var name = [stack.length, page.tab, page.app, page.idea, typeof page.shot, page.sure, page.back, page.search, page.find, page.ready, page.look, page.step, page.from, page.other, shop.step].join(), first = React.useRef({}), main = React.useRef(null);
    var lastTab = React.useRef(null), finder = React.useRef(null), pill = React.useRef(null), filterer = React.useRef(null), sorter = React.useRef(null), opened = React.useRef(null);

    // Chosen once per page: a layer that moves to another tile later would make both tiles new, and the selection is lost.
    if (first.current.name !== name)
      first.current = {name: name, at: page.at, rows: {}, spots: {}, moves: {}};

    sight = first.current;

    function pick(at, more, style, inside) {
      if (first.current.at === undefined)
        first.current.at = at;

      var props = copy(more);

      props.key = props.at = at;
      props.style = style;
      props.start = first.current.at === at ? start : null;
      return h(Pick, props, inside);
    }

    function openApp(one) {
      return function () { shopGo({app: one.id, at: "go"}); };
    }

    // The part below the top that moves up and down, made of rows.
    function moving(top) {
      sight.height = 1080 - top;
      return h.apply(null, [native.Animated.View, {style: {position: "absolute", left: 0, top: top, width: 1920, transform: [{translateY: gliding("")}]}}].concat(Array.prototype.slice.call(arguments, 1)));
    }

    function row(name, style) {
      style.opacity = gliding("~" + name, 1);
      return h.apply(null, [native.Animated.View, {key: name, onLayout: placed(name), style: style}].concat(Array.prototype.slice.call(arguments, 2)));
    }

    // A square picture with the name below it. The name is outside, or the moving frame goes around it too.
    function square(at, one, shelf) {
      return h(native.View, {key: at, onLayout: shelf && placed(shelf, at), style: {width: 228, marginRight: GAP}}, pick(at, {aim: one, label: one.name, onPress: openApp(one)}, {width: 228, height: 228, borderRadius: 16},
        [h(Icon, {key: "icon", app: one, line: /^line/.test(shelf) ? +shelf.slice(4) : 0}), h(Badge, {key: "badge", app: one})]),
        words(one.name, 24, {marginTop: 10}, 1), words(shopIs(one) || (one.players ? "Players: " + one.players : size(one.size)), 21, {color: DIM}, 1));
    }

    // The PS5 keeps a picture as big as it is in the file, unless you ask for less.
    function photo(one, width, height, more) {
      var style = copy(more || {});

      style.width = width;
      style.height = height;
      style.borderRadius = 16;
      style.opacity = one.art ? 1 : 0.35;
      return h(native.Image, {key: "art", source: {uri: one.art || one.icon, resize: one.art ? {width: Math.round(height * 32 / 9), height: 2 * height} : {width: 512, height: 512}}, resizeMode: "cover", style: style});
    }

    function wide(at, one, shelf, big) {
      var width = big ? 560 : 358, height = big ? 315 : 201;

      return h(native.View, {key: at, onLayout: placed(shelf, at), style: {width: width, marginRight: GAP}}, pick(at, {aim: one, label: one.name, onPress: openApp(one)}, {width: width, height: height, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.06)"},
        [photo(one, width, height), h(native.Image, {key: "icon", source: {uri: one.icon}, style: {position: "absolute", left: 16, bottom: 16, width: 72, height: 72, borderRadius: 12}}), h(Badge, {key: "badge", app: one})]),
        words(one.name, big ? 27 : 24, {marginTop: 10}, 1), words(shopIs(one) || !big && one.news || one.text, big ? 24 : 21, {color: DIM}, 1));
    }

    // Right on the last thing in a row, and Left on the first, would jump to a tile of another row that is off the screen.
    function stay() {
      return false;
    }

    // text: a line below the title, with a bigger title. name: what the row is called, when that isn't its title.
    function shelf(title, tiles, text, name) {
      name = name || title;
      tiles = tiles.map(function (tile, i) {
        return i > 0 && i < tiles.length - 1 ? tile : React.cloneElement(tile, i ? {onRightKeyDown: stay} : tiles.length > 1 ? {onLeftKeyDown: stay} : {onLeftKeyDown: stay, onRightKeyDown: stay});
      });

      return tiles.length ? row(name, {marginBottom: text ? 48 : 36}, words(title, text ? 36 : 30, {marginLeft: MARGIN, marginBottom: text ? 0 : 14}), text ? words(text, 24, {marginLeft: MARGIN, marginBottom: 14, color: DIM}) : null,
        h(native.Animated.View, {style: {flexDirection: "row", paddingLeft: MARGIN, paddingTop: 6, paddingBottom: 6, transform: [{translateX: gliding(name)}]}}, tiles)) : null;
    }

    // Ideas are a row of big pictures, or one wide banner that opens a page, in turn.
    function idea(one, i) {
      var name = "idea" + i, list = one.apps.map(appOf), shown = list.slice(0, 3), width = Math.floor((1174 - GAP * (shown.length - 1)) / shown.length);

      if (i % 2 === 0)
        return shelf(one.name, list.map(function (app) { return wide("k" + i + app.id, app, name, true); }), one.text, name);

      return row(name, {paddingLeft: MARGIN, paddingTop: 6, marginBottom: 48}, h(native.View, {onLayout: placed(name, "i" + i), style: {width: WIDE}},
        pick("i" + i, {aim: one, label: one.name, left: stay, right: stay, onPress: function () { shopGo({idea: i}); }}, {width: WIDE, height: 400, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.1)"},
          [h(native.View, {key: "text", style: {position: "absolute", left: 40, top: 0, width: 450, height: 400, justifyContent: "center"}}, words(one.name, 45, {}, 2), words(one.text, 27, {marginTop: 8, marginBottom: 20}, 3), words("See all " + list.length, 24, {color: DIM})),
           h(native.View, {key: "art", style: {position: "absolute", right: 28, top: 28, flexDirection: "row"}}, shown.map(function (app, n) { return h(native.View, {key: app.id}, photo(app, width, 344, {marginLeft: n ? GAP : 0})); }))])));
    }

    function ideas() {
      var all = shop.ideas.map(function (one, i) { return h(Later, {key: "idea" + i, near: function () { return i < here().deep; }, make: function () { return idea(one, i); }}); });

      return all.concat(h(Later, {key: "all", near: function () { return shop.ideas.length < here().deep; }, make: function () {
        return h(React.Fragment, null, row("all", {}, words("All apps", 36, {marginLeft: MARGIN, marginBottom: 14})), grid(shopSort(shop.apps, 2), "a"));
      }}));
    }

    // "Did it work well?" as the first row. Nothing jumps to it, and leaving it alone is fine: the helper won't ask again.
    function question(app) {
      var aim = copy(app);

      aim.cross = "Answer";

      function say(what) {
        return function () {
          helper("POST", what + "?id=" + app.id).then(null, function (e) { log("store " + what + ": " + JSON.stringify(e)); });
          shop.thanks = true;
          page.at = first.current.at = "n" + shopSort(shop.apps, 1)[0].id;  // the buttons go away, and you are on one of them

          if (what === "fails")
            shopGo({app: app.id, back: true});
          else
            redraw();
        };
      }

      return row("ask", {flexDirection: "row", alignItems: "center", height: 72, paddingLeft: MARGIN, marginBottom: 24},
        h(native.Image, {source: {uri: app.icon}, style: {width: 60, height: 60, borderRadius: 12, marginRight: 20}}),
        words(shop.thanks ? "Thank you!" : "Did " + app.name + " work well?", 30, {marginRight: 32}, 1),
        shop.thanks ? null : chip("yes", "Yes", false, say("works"), {aim: aim, left: stay}), shop.thanks ? null : chip("no", "No", false, say("fails"), {aim: aim, right: stay}));
    }

    function popular() {
      return shelf("Popular", shopSort(shop.apps, 0).slice(0, 10).map(function (one, i) {
        return h(native.View, {key: one.id, onLayout: placed("Popular", "p" + one.id), style: {flexDirection: "row"}}, h(native.View, {style: {width: i === 9 ? 104 : 62, height: 228, justifyContent: "flex-end"}}, words(String(i + 1), 72, {color: "rgba(255,255,255,0.45)"})), square("p" + one.id, one));
      }));
    }

    function alike(app) {
      var same = function (one) { return one.tags.filter(function (tag) { return app.tags.indexOf(tag) >= 0; }).length; };

      return shopSort(shop.apps.filter(function (one) { return one !== app && one.tab === app.tab; }), 0).sort(function (a, b) { return same(b) - same(a); }).slice(0, 10);
    }

    // Like an app you have, another one every day. Made once per visit, or it changes while you look at it.
    function because() {
      if (!shop.because) {
        var fresh = function (app) { return alike(app).filter(function (one) { return !one.installed && one.tags.some(function (tag) { return app.tags.indexOf(tag) >= 0; }); }); };
        var have = shop.apps.filter(function (app) { return app.installed && fresh(app).length > 1; }), app = have[Math.floor(Date.now() / 864e5) % have.length];

        shop.because = {title: app && "Because you have " + app.name, apps: app ? fresh(app) : []};
      }

      return shelf(shop.because.title, shop.because.apps.map(function (one) { return square("r" + one.id, one, shop.because.title); }));
    }

    function discover() {
      var fresh = shopSort(shop.apps, 1).slice(0, 12);

      if (first.current.at === undefined && fresh.length)
        first.current.at = "n" + fresh[0].id;

      page.deep = page.deep || 2;
      sight.lift = 254;
      return moving(404, shop.ask && fresh.length ? question(appOf(shop.ask)) : null,
        shelf("New and updated", fresh.map(function (one) { return wide("n" + one.id, one, "New and updated"); })),
        because(), popular(), ideas());
    }

    function grid(list, mark, wide, left) {
      var lines = [], i;

      for (i = 0; i < list.length; i += wide || 7)
        lines.push(list.slice(i, i + (wide || 7)));

      return lines.map(function (line, i) {
        return h(Later, {key: "line" + i, near: function () { return i < (here().seen || 4) + 4; }, make: function () {
          return row("line" + i, {flexDirection: "row", paddingLeft: left || MARGIN, paddingTop: 6, marginBottom: 24}, line.map(function (one) { return square(mark + one.id, one, "line" + i); }));
        }});
      });
    }

    function chip(at, text, on, press, more) {
      more = copy(more || {});
      more.label = text;
      more.onPress = press;
      return pick(at, more, {height: 60, borderRadius: 30, paddingLeft: 28, paddingRight: 28, marginRight: 14, justifyContent: "center", backgroundColor: on ? "rgba(255,255,255,0.24)" : "rgba(255,255,255,0.06)"}, words(text, 27));
    }

    // Opens a list of choices below it.
    function opener(at, text, more) {
      more.label = text;
      more.onPress = function () { page.menu = at; redraw(); };
      return pick(at, more, {height: 64, borderRadius: 32, paddingLeft: 28, paddingRight: 22, flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.12)"},
        [h(native.View, {key: "text"}, words(text, 27)), h(native.View, {key: "icon"}, icon("arrow_down", 32, {marginLeft: 12}))]);
    }

    function kind(tab) {
      var tag = filters[tab], list = shopSort(shop.apps.filter(function (one) { return one.tab === tab && (!tag || one.tags.indexOf(tag) >= 0); }), sorting);

      if (first.current.at === undefined && list.length)
        first.current.at = "g" + list[0].id;

      return moving(150,
        row("filters", {flexDirection: "row", paddingLeft: MARGIN, paddingTop: 18, marginBottom: 28, width: MARGIN + WIDE},
          opener("filter", FILTERS[tab] + ": " + (tag || "All"), {layer: filterer, left: stay, right: to(sorter)}), h(native.View, {style: {flex: 1}}),
          opener("sort", "Sort by: " + SORTS[sorting], {layer: sorter, left: to(filterer), right: stay})),
        grid(list, "g"));
    }

    // What is behind the two buttons.
    function choices() {
      var tab = page.tab, all = shop.apps.filter(function (one) { return one.tab === tab; }), tags = {};

      function choose(text, on, set, number) {
        return {text: text, on: on, number: number, press: function () { set(); page.menu = null; redraw(); }};
      }

      if (page.menu === "sort")
        return SORTS.map(function (text, i) { return choose(text, sorting === i, function () { sorting = i; }); });

      all.forEach(function (one) { one.tags.forEach(function (tag) { tags[tag] = (tags[tag] || 0) + 1; }); });
      return [choose("All", !filters[tab], function () { filters[tab] = null; }, all.length)].concat(Object.keys(tags).sort().map(function (tag) {
        return choose(tag, filters[tab] === tag, function () { filters[tab] = tag; }, tags[tag]);
      }));
    }

    function ideaPage(idea) {
      return moving(150,
        row("title", {paddingLeft: MARGIN, paddingTop: 10, marginBottom: 36}, words(idea.name, 45), words(idea.text, 30, {color: DIM})), grid(idea.apps.map(appOf), "g"));
    }

    // The order is made once per visit, or a tile you are on could move away when it is done.
    function mine() {
      var order = first.current.order = first.current.order || shopSort(shop.apps.concat(shop.others).filter(function (app) { return shopIs(app); }), 2).sort(function (a, b) {
        var rank = function (app) { return shopBusy(app) ? 0 : shopWaits(app) ? 1 : app.update ? 2 : app.other ? 4 : 3; };
        return rank(a) - rank(b);
      });
      var old = shop.apps.concat(shop.others).filter(function (app) { return app.update && !shopBusy(app) && !shopWaits(app) && !shopOther(app); });

      // The app you were on can be gone, when you come back from removing it.
      if (first.current.at !== "all" && !order.some(function (app) { return "g" + app.id === first.current.at; }))
        first.current.at = order.length ? "g" + order[0].id : undefined;

      return moving(150,
        row("filters", {flexDirection: "row", alignItems: "center", paddingLeft: MARGIN, paddingTop: 18, marginBottom: 28, width: MARGIN + WIDE},
          chip("all", old.length ? "Update all (" + old.length + ")" : order.some(function (app) { return app.update && !shopOther(app); }) ? "Updating" : "No updates", old.length, function () {
            old.forEach(function (app) { delete shop.before[app.id]; });
            Promise.all(old.map(function (app) { return helper("POST", "install?id=" + app.id); })).then(shopWatch, function (e) {
              log("store update all: " + JSON.stringify(e));
              shopStep({step: "off", apps: []});
            });
          }, {right: stay}), h(native.View, {style: {flex: 1}}), words(shop.free ? size(shop.free) + " free on the PS5" : "", 27, {color: DIM})),
        order.length ? grid(order, "g") : words("Apps from the store that are on this PS5 show up here.", 30, {marginLeft: MARGIN, marginTop: 24}));
    }

    function search() {
      var found = shopFind(page.text || "");

      // The field keeps its own text. It is only told what was in it when you come back.
      if (first.current.text === undefined)
        first.current.text = page.text || "";
      if (first.current.at === undefined || (first.current.at !== "field" && !found.length))
        first.current.at = "field";

      // Sony's keyboard opens below the field and covers the left half, so what is found is on the right.
      return h(React.Fragment, null,
        h(native.View, {style: {position: "absolute", left: MARGIN, top: 160}},
          h(native.FocusLayerPS, {ref: first.current.at === "field" ? start : null, onHighlight: function () { page.at = "field"; aimed = null; reveal("field"); }},
            h(native.TextInput, {placeholder: "Search by name, or what it does", defaultValue: first.current.text, onChangeText: function (text) { page.text = text; redraw(); }, style: {width: 864, height: 72, fontSize: 30, color: "#ffffff"}}))),
        moving(150, found.length ? grid(found, "g", 3, 1100) : words("Nothing found. Try another word.", 30, {marginLeft: 1100, marginTop: 24})));
    }

    // A question on a page of its own, so nothing is lost with one press too many. The first answer changes nothing.
    function asking(title, text, answers) {
      return h(native.View, {style: {position: "absolute", left: 304, top: 0, width: 1312, height: 1080, alignItems: "center", justifyContent: "center"}},
        h(native.Image, {source: {uri: app.icon}, style: {width: 176, height: 176, borderRadius: 16}}), words(title, 45, {marginTop: 36, textAlign: "center"}),
        words(text, 30, {marginTop: 12, marginBottom: 48, width: 1000, textAlign: "center", color: DIM}),
        h(native.View, {style: {flexDirection: "row"}}, answers.filter(Boolean).map(function (one, i) {
          var answer = h(native.Button, {key: one[0], title: one[0], onPress: one[1], style: {width: 384, height: 72, marginLeft: i ? GAP : 0}});

          return i ? answer : h(native.FocusLayerPS, {key: one[0], ref: start}, answer);
        })));
    }

    function sure() {
      return asking("Remove " + app.name + "?", "This frees up about " + size(app.disk) + ". Everything in its folder is deleted too: settings, saves and game files you put there.",
        [["Keep it", shopBack], ["Remove", function () { shopBack(); shopAsk("remove", app); }]]);
    }

    // A line you can choose, with what it is below it.
    function choice(at, title, text, width, press) {
      return row(at, {paddingLeft: 1920 - MARGIN - width, paddingTop: 6, marginBottom: 14}, h(native.View, {onLayout: placed(at, at), style: {width: width}},
        pick(at, {label: title, right: stay, onPress: press}, {width: width, borderRadius: 16, paddingLeft: 28, paddingRight: 28, paddingTop: 14, paddingBottom: 14, backgroundColor: "rgba(255,255,255,0.06)"},
          [h(native.View, {key: "title"}, words(title, 30, {}, 1)), h(native.View, {key: "text"}, words(text || " ", 24, {color: DIM}, 1))])));
    }

    // Like the search: Sony's keyboard covers the left half, so what was found is on the right.
    function find() {
      var typed = (/^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([\w.-]+\/[\w.-]+?)(?:\.git)?(?:\/.*)?$/i.exec((page.text || "").trim()) || [])[1];
      var hits = typed && !/^github\.com\//i.test(typed) ? [{page: typed, text: "Use this page"}] : page.hits || [];

      if (first.current.text === undefined)
        first.current.text = page.text || "";
      if (first.current.at === undefined || (first.current.at !== "field" && !hits.length))
        first.current.at = hits.length ? "h0" : "field";

      return h(React.Fragment, null,
        h(native.View, {style: {position: "absolute", left: MARGIN, top: 150, width: 800}},
          words("Where do updates for " + app.name + " come from?", 45, {marginBottom: 12}, 2),
          words(hits.length ? "Choose the page of the people who make it, or type it:" : page.hits ? page.off || "Nothing found. You can type its page:" : "Looking on GitHub...", 30, {color: DIM, marginBottom: 28}),
          h(native.FocusLayerPS, {ref: first.current.at === "field" ? start : null, onHighlight: function () { page.at = "field"; aimed = null; reveal("field"); }},
            h(native.TextInput, {placeholder: "owner/name", defaultValue: first.current.text, onChangeText: function (text) { page.text = text; redraw(); }, style: {width: 800, height: 72, fontSize: 30, color: "#ffffff"}}))),
        moving(150, hits.map(function (one, i) { return choice("h" + i, one.page, one.text, 860, function () { pageLook(app, one.page); }); })));
    }

    // What is on the page they chose.
    function look() {
      var found = page.found || {};

      if (page.step === "files")
        return moving(150, row("title", {paddingLeft: MARGIN, paddingTop: 10, marginBottom: 28}, words("Which file is for the PS5?", 45), words("The newest release of " + page.look + " has more than one.", 30, {color: DIM})),
          found.files.map(function (one, i) { return choice("f" + i, one.name, size(one.size), WIDE, function () { pagePick(app, page, one.name); }); }));
      if (page.step === "sure")
        return asking("Get updates from " + found.page + "?", "BetterPS5 hasn't checked this app. Only add a page you trust.\nNewest " + (found.newest.test ? "version, a test version" : "version") + ": " + found.newest.tag + ", " + size(found.newest.size) + ".",
          [["Cancel", shopBack], ["Add this page", function () { pageSave(app, "page", found); }]]);

      return asking(page.step === "asking" ? "Looking at " + page.look + "..." : page.look || app.name, page.step === "asking" ? " " : page.says, [["Back", shopBack]]);
    }

    function source() {
      return asking("Updates for " + app.name, "They come from github.com/" + app.page + ". BetterPS5 looks there once a day.",
        [["Keep it", shopBack], ["Choose another page", function () { pageFind(app); }], ["Stop updates", function () { pageSave(app, "nopage"); }]]);
    }

    function other() {
      var there = appOf(page.other), listed = there && !there.other;

      return asking(listed ? there.name + " is in our store" : "Install it as a separate app?",
        listed ? "The new download of " + app.name + " is an app that our store has too. Get it there, then it also gets its updates from us." :
          "This download has another app ID, " + page.other + ". The PS5 sees it as a separate app, so your saves and settings stay with the old one. " +
            (there && there.installed ? "You already have the separate app, so that one is updated." : "The old one stays until you remove it in Settings, under Storage."),
        [["Not now", shopBack], listed ? ["See it in the store", function () { stack = [{tab: there.tab}, {app: there.id, at: "go"}]; aimed = null; redraw(); }] : ["Install", function () { pageAccept(app, page.other); }]]);
    }

    // After "No", and behind "Older version". What it does shows on the app's own page, so that comes next.
    function older() {
      function then(act) {
        return function () {
          stack.pop();

          if (!here().app)
            stack.push({app: app.id, at: "go"});

          act();
        };
      }

      return asking(app.back ? "Go back to version " + app.older.version + "?" : "Keep " + app.name + "?",
        app.back ? "Your settings and saves stay, but an older version can't always use them. The store offers the next version again when it is out." :
          "There is no older version to go back to. The next update may fix it.",
        [["Keep it", shopBack], app.back && ["Go back", then(function () { redraw(); shopAsk("back", app); })], !app.other && ["Remove", then(function () { shopGo({app: app.id, sure: true}); })]]);
    }

    // The buttons next to the big one. at: its name while you are on it.
    function button(at, title, press, width) {
      return h(native.FocusLayerPS, {key: at, onRightKeyDown: at === extra[extra.length - 1] ? stay : undefined, onHighlight: function () { page.at = "go"; aimed = null; reveal(at); }, style: {marginLeft: GAP}}, h(native.Button, {title: title, onPress: press, style: {width: width || 260, height: 72}}));
    }

    function appPage() {
      var trouble = shopTrouble(app), info = [["Players", app.players], ["Size", app.size ? size(app.size) : ""], ["Version", app.gone_back ? app.older.version : app.version], ["Made by", app.by]];
      var like = alike(app);

      return moving(136,
        row("app", {paddingLeft: MARGIN, paddingTop: 24, width: MARGIN + WIDE},
          h(native.Image, {source: {uri: app.icon}, style: {width: 176, height: 176, borderRadius: 16}}), words(app.name, 54, {marginTop: 22}, 1), words(app.text, 30, {marginTop: 4, marginBottom: 22}, 1),
          h(native.View, {style: {flexDirection: "row", alignItems: "center", height: 84}},
            h(native.FocusLayerPS, {ref: first.current.at === "go" ? start : main, onRightKeyDown: extra.length ? undefined : stay, onHighlight: function () { page.at = "go"; aimed = null; reveal("go"); }},
              h(native.Button, {title: shopAction(app), onPress: function () { shopAct(app); }, style: {width: 384, height: 72}})),
            extra.indexOf("open") < 0 ? null : button("open", "Open", function () { shopOpen(app); }),
            extra.indexOf("older") < 0 ? null : button("older", "Older version", function () { shopGo({app: app.id, back: true}); }),
            extra.indexOf("remove") < 0 ? null : button("remove", "Remove", function () { shopGo({app: app.id, sure: true}); }),
            extra.indexOf("page") < 0 ? null : button("page", app.page ? "GitHub page" : "Get updates from GitHub", function () { if (app.page) shopGo({app: app.id, from: true}); else pageFind(app); }, app.page ? 260 : 460),
            shopBusy(app) ? h(Bar, {width: 600, style: {marginLeft: 44}}) : trouble ? words(trouble, 24, {marginLeft: 44, width: 1300 - 282 * extra.length - (app.other && !app.page ? 200 : 0)}, 3) : null),
          h(native.View, {style: {flexDirection: "row", marginTop: 40, marginBottom: 56}}, info.filter(function (one) { return one[1]; }).map(function (one) {
            return h(native.View, {key: one[0], style: {marginRight: 60}}, words(one[0], 21, {color: DIM}), words(one[1], 24, {}, 1));
          }))),
        shelf("Pictures", app.shots.map(function (shot, i) {
          frames[i] = frames[i] || {current: null};

          return h(native.View, {key: shot, onLayout: placed("Pictures", "x" + i), style: {marginRight: GAP}}, pick("x" + i, {layer: frames[i], label: "Picture " + (i + 1), onPress: function () { page.shot = i; redraw(); }}, {width: 480, height: 270, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.06)"},
            h(native.Image, {source: {uri: shot}, resizeMode: "cover", style: {width: 480, height: 270, borderRadius: 16}})));
        })),
        app.news && !app.gone_back ? row("news", {paddingLeft: MARGIN, marginBottom: 44, width: MARGIN + 1312}, words("New in this version", 30, {marginBottom: 6}), words(app.news, 24, {color: DIM})) : null,
        shelf("More like this", like.map(function (one) { return square("l" + one.id, one, "More like this"); })));
    }

    function focus(layer) {
      if (layer.current && typeof layer.current.focus === "function")
        layer.current.focus();
    }

    function begin() {
      focus(start);
    }

    // The PS5 goes to whatever is nearest, which from the end of the top bar is a tile below it. So these name their neighbour.
    function to(layer) {
      return function (event) {
        if (event && event.keyEventType === "Down")
          focus(layer);

        return false;
      };
    }

    function turning(by) {
      return function (event) {
        if (event && event.keyEventType === "Down")
          shopTurn(by);

        return false;
      };
    }

    var busy = shop.step === "open" && shopWorking() && appOf(shop.job.id);
    var extra = !app || shopBusy(app) || shopWaits(app) ? [] : (app.update ? ["open"] : app.back ? ["older"] : []).concat(app.other ? (app.ours ? ["page"] : []) : app.ours ? ["remove"] : []);

    // Nothing is selected after another page opens, so go to where you were on it.
    React.useEffect(begin, [name]);

    // A list of choices was closed: back to its button.
    React.useEffect(function () {
      if (!page.menu && opened.current)
        focus(opened.current === "sort" ? sorter : filterer);

      opened.current = page.menu;
    }, [page.menu]);

    // The progress at the top right goes away when it is done, also when you are on it.
    React.useEffect(function () {
      if (!busy && sight.now === "progress")
        begin();
    }, [!busy]);

    // The same for the question.
    React.useEffect(function () {
      if (shop.thanks)
        begin();
    }, [shop.thanks]);

    // The same for the smaller buttons of an app: then go to the big one.
    React.useEffect(function () {
      if ((sight.now === "open" || sight.now === "older" || sight.now === "remove" || sight.now === "page") && extra.indexOf(sight.now) < 0)
        focus(first.current.at === "go" ? start : main);
    }, [extra.join()]);

    // One picture on the whole screen. Its neighbours are already there, so they slide in.
    if (typeof page.shot === "number")
      return h(native.View, {style: {width: 1920, height: 1080, overflow: "hidden", backgroundColor: "#000000"}},
        h(native.Animated.View, {style: {position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: [{translateX: gliding("full", -1920 * page.shot)}]}}, app.shots.map(function (shot, i) {
          return Math.abs(i - page.shot) > 1 ? null : h(native.Image, {key: shot, source: {uri: shot}, resizeMode: "contain", style: {position: "absolute", left: 1920 * i, top: 0, width: 1920, height: 1080}});
        })),
        h(native.FocusLayerPS, {ref: start}, h(native.View, {focusable: true, accessibilityLabel: "Picture " + (page.shot + 1), onPress: shopBack, onLeftKeyDown: turning(-1), onRightKeyDown: turning(1), style: {width: 1920, height: 1080}})),
        app.shots.length < 2 ? null : h(native.View, {pointerEvents: "none", style: {position: "absolute", left: 0, top: 984, width: 1920, alignItems: "center"}},
          h(native.View, {style: {flexDirection: "row", alignItems: "center", height: 64, borderRadius: 32, paddingLeft: 24, paddingRight: 24, backgroundColor: "rgba(15,16,21,0.85)"}},
            icon("controller_key_l1", 40), words((page.shot + 1) + " of " + app.shots.length, 27, {marginLeft: 20, marginRight: 20}), icon("controller_key_r1", 40))));

    if (shop.step !== "open")
      return h(React.Fragment, null, words("Store", 45, {position: "absolute", left: MARGIN, top: 71}),
        h(native.View, {style: {position: "absolute", left: 304, top: 170, width: 1312, height: 696, justifyContent: "center"}},
          words(shop.step === "off" ? "The store isn't running.\nRestart the PS5 and load BetterPS5 again." : "Getting the list of apps...", 30, {textAlign: "center"})),
        h(native.FocusLayerPS, {ref: start, style: {position: "absolute", left: 768, top: 918}}, h(native.Button, {title: "Close", onPress: function () { show(null); }, style: {width: 384, height: 72}})));

    var lone = page.sure || page.back || page.find || page.look !== undefined || page.from || page.other;
    var body = page.sure ? sure() : page.back ? older() : page.find ? find() : page.look !== undefined ? look() : page.from ? source() : page.other ? other() : app ? appPage() : page.search ? search() : page.idea !== undefined ? ideaPage(shop.ideas[page.idea]) : page.tab === "discover" ? discover() : page.tab === "mine" ? mine() : kind(page.tab);

    return h(React.Fragment, null,
      lone || (!app && page.tab !== "discover") ? null : h(Art, {key: "art", app: app}),
      h(native.View, {key: "top", style: {position: "absolute", left: MARGIN, top: 44, width: WIDE, height: 76, flexDirection: "row", alignItems: "center"}},
        stack.length > 1 ? words("Store", 36) : h(native.View, {style: {flexDirection: "row", alignItems: "center", marginLeft: -18}},
          Object.keys(SHOP_TABS).map(function (tab) {
            var last = tab === "mine", name = h(Top, {key: tab, accessibilityLabel: SHOP_TABS[tab], onRightKeyDown: last ? to(finder) : undefined, onFocus: function () { aimed = null; sight.now = "tab"; }, onPress: function () { shopTab(tab); }, style: {paddingLeft: 18, paddingRight: 18, height: 64, justifyContent: "center", borderRadius: 12}},
              words(SHOP_TABS[tab], 36, tab === page.tab ? {fontWeight: "bold"} : {color: "rgba(255,255,255,0.6)"}));

            return last ? h(native.FocusLayerPS, {key: tab, ref: lastTab}, name) : name;
          })),
        h(native.View, {style: {flex: 1}}),
        stack.length > 1 ? null : h(native.FocusLayerPS, {ref: finder}, h(Top, {accessibilityLabel: "Search", onLeftKeyDown: to(lastTab), onRightKeyDown: to(pill), onFocus: function () { aimed = null; sight.now = "tab"; }, onPress: function () { shopGo({search: true}); }, style: {width: 64, height: 64, borderRadius: 32, marginRight: 14, alignItems: "center", justifyContent: "center"}},
          icon("search", 40))),
        busy && !lone ? h(native.FocusLayerPS, {ref: pill}, h(Top, {onLeftKeyDown: stack.length > 1 ? undefined : to(finder), accessibilityLabel: shopIs(busy) + " " + busy.name, onRightKeyDown: stay, onFocus: function () { aimed = null; sight.now = "progress"; }, onPress: function () { if (app !== busy) shopGo({app: busy.id, at: "go"}); }, style: {height: 64, borderRadius: 32, paddingLeft: 24, paddingRight: 26, flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.12)"}},
          icon("download", 34), h(Percent))) : null),
      page.tab === "discover" ? h(Say, {key: "say"}) : null,
      h(native.View, {key: name, style: {position: "absolute", left: 0, top: 0, width: 1920, height: 1080}, pointerEvents: "box-none"}, body),
      page.menu ? h(Choices, {key: "menu", right: page.menu === "sort", list: choices()}) : null);
  }

  // ---- Settings ----
  // Like Sony's: categories, and in each of them groups on the left with what is in them on the right.
  // corner: the group you are on, and the line on the right (null while you are on the left).
  var corner = {side: null, row: null}, leaveSide = null, disk = {step: "looking"}, facts5 = {}, notes = {}, pruning = null, spared = {}, far = false;  // far: the library asked for the page that is open
  var HUES = {games: "#46a3ff", homebrew: "#ec5f9f", media: "#7a3fe0", emulators: "#e8730c", other: "#d9d9cf"};
  var SWITCHES = /^(tools|filenames|tidy)$/;
  var WHY = {
    no_drive: "Connect a USB drive first. It has to be formatted as exFAT or FAT32.",
    no_backup: "There is no backup on this drive.",
    broken: "The backup on this drive is damaged, so nothing was changed.",
    full: "The drive couldn't be written to. It may be full.",
    open: "Close the open game or app first."
  };

  function category(name, start) {
    return function () {
      corner = {side: null, row: null};
      notes = {};
      show(name);

      if (start)
        start();
    };
  }

  // ---- A new version of BetterPS5 ----
  // The helper looks for it and downloads it (store/update.h), the starter changes to it. Here it is only asked and shown.
  var update = {}, front = null, updateBack = null;  // front: the page that is open. updateBack: the one to go back to, none when the question came by itself

  function updateAsk(path) {
    return helper(path ? "POST" : "GET", "update" + (path ? "?" + path : "")).then(function (now) { update = now; }, function (e) {
      log("update: " + JSON.stringify(e));
      update = {step: "off"};
    }).then(function () { if (redraw) redraw(); });
  }

  // Asks on, also when the page is closed while it downloads: when it is there, the question comes by itself.
  function updateDo(path) {
    updateAsk(path).then(function again() {
      if (update.step === "downloading" || update.step === "looking")
        g.setTimeout(function () { updateAsk().then(again); }, 1000);
      else if (path === "get")
        updateOffer();
    });
  }

  function updateOpen(from, path) {
    updateBack = from;
    show("update");

    if (path)
      updateDo(path);
  }

  // Once per version, and never over a page or a game: the helper knows both.
  function updateOffer() {
    helper("GET", "update").then(function (now) {
      if (!now.ask || front)
        return;

      update = now;
      updateOpen(null);
      helper("POST", "update?asked").then(null, function (e) { log("update asked: " + JSON.stringify(e)); });
    }, function () {});  // the helper may still be starting
  }

  function updateLoad() {
    var version = update.version;

    update = {step: "loading", version: version};
    helper("POST", "update?load").then(function (answer) { return answer.ok ? later(60000).then(function () { return "slow"; }) : answer.why; }, function () { return "helper"; }).then(function (why) {
      update = {step: "stuck", why: why, version: version};

      if (redraw)
        redraw();
    });

    if (redraw)
      redraw();
  }

  function updatePage() {
    var name = "BetterPS5 " + update.version, leave = function (text) { return {name: text, press: function () { show(updateBack); }}; };
    var act = function (text, path) { return {name: text, press: function () { updateDo(path); }}; }, page = {title: "Update BetterPS5", from: updateBack, box: !updateBack, rows: [leave("Close")]};
    var why = {
      network: "BetterPS5 couldn't reach the internet, or the download broke off.",
      broken: "The download was damaged, so nothing was changed.",
      space: "There isn't enough space on this PS5.",
      test: "This is a test version. It doesn't look for new ones.",
      busy: "Something is being installed. Try again when it is done.",
      open: WHY.open
    }[update.why] || "That didn't work. Restart the PS5 and load BetterPS5, then the new version starts by itself.";

    if (update.step === "offer") {
      page.text = name + " is ready. You have version " + update.now + ".";
      page.news = update.news;
      page.rows = [act("Update", "get"), leave("Later")];
    } else if (update.step === "downloading") {
      page.text = "Downloading " + name + "\n\nYou can close this page, it goes on.";
      page.bar = update.size ? update.done / update.size : 0;
    } else if (update.step === "ready") {
      page.text = name + " is downloaded.\n\nLoading it takes about half a minute, and you briefly see Sony's own menu.\nOr it starts the next time you load BetterPS5.";
      page.rows = [{name: "Load it now", press: updateLoad}, leave("Later")];
    } else if (update.step === "loading") {
      page.text = "Loading " + name + "...\n\nThe home screen goes away for a moment.";
    } else if (update.step === "stuck") {
      page.text = why;
      page.rows = [{name: "Try again", press: updateLoad}, leave("Close")];
    } else if (update.step === "bad") {
      page.text = name + " didn't start properly, so you have version " + update.now + " again.\nYour apps and settings are fine.";
      page.rows = [act("Try it again", "again"), leave("Close")];
    } else if (update.step === "failed") {
      page.text = why;
      page.rows = update.why === "test" ? page.rows : [act("Try again", update.version ? "get" : "look"), leave("Close")];
    } else {
      page.text = update.step === "none" ? "You have the newest version of BetterPS5, " + update.now + "." : update.step === "off" ? "BetterPS5's helper doesn't answer. Try again in a minute." : "Looking for a new version...";
    }

    return page;
  }

  // Something our helper does once. What came of it shows under the line.
  function errand(key, path, doing, after) {
    notes[key] = doing;
    helper("POST", path).then(function (answer) {
      notes[key] = answer.ok ? after(answer) : WHY[answer.why] || "That didn't work. Try again.";
    }, function (e) {
      log(path + ": " + JSON.stringify(e));
      notes[key] = "BetterPS5's helper doesn't answer. Try again in a minute.";
    }).then(function () { if (redraw) redraw(); });
    return {};
  }

  // A backup: the same lines as if you had chosen everything again, so the engine checks and keeps each.
  function restored(menu) {
    var fits = function (id) { return typeof menu[id] === "string" && (SWITCHES.test(id) || id === "shop" || id === "background" || /^[A-Z]{4}\d{5}$/.test(id)) && /^\w+$/.test(menu[id]); };

    Object.keys(moved).forEach(function (id) { if (!fits(id)) move(id, SWITCHES.test(id) ? "off" : "auto", true); });
    Object.keys(menu).filter(fits).forEach(function (id) { move(id, menu[id], true); });
    place("tools", moved.tools || "off");  // now look at the rows again
    caring();
    return "Your settings are back.";
  }

  function factsStart() {
    updateAsk();
    helper("GET", "about").then(function (answer) { facts5.ours = answer; if (redraw) redraw(); }, function () { facts5.ours = null; if (redraw) redraw(); });
    ask("version").then(function (answer) { facts5.mounter = answer.shadowmount_version || "Running"; if (redraw) redraw(); }, function () { facts5.mounter = "Not running"; if (redraw) redraw(); });
  }

  // ShadowMount+ knows every app with its size and every drive.
  function diskStart() {
    return Promise.all([ask("storage"), ask("games", {include_size: true}, 30000)]).then(function (answers) {
      var sticks = 0, drives = answers[0].mounts.filter(function (one) {
        return one.mount_point === "/user" || (/^\/mnt\/(usb\d|ext[01])$/.test(one.mount_point) && one.total_bytes > 5e8);  // not the tiny second part some sticks have
      }).sort(function (a, b) { return a.mount_point === "/user" ? -1 : b.mount_point === "/user" ? 1 : a.mount_point < b.mount_point ? -1 : 1; });

      drives = drives.map(function (one) {
        var at = one.mount_point;

        return {at: at, size: one.total_bytes, free: one.available_bytes, apps: [],
                name: at === "/user" ? "Console Storage" : at === "/mnt/ext1" ? "M.2 SSD Storage" : at === "/mnt/ext0" ? "USB Extended Storage" : "USB Drive" + (++sticks > 1 ? " " + sticks : "")};
      });
      answers[1].games.forEach(function (one) {
        var id = one.title_id, item = known[id] || {titleId: id, titleName: one.title_name}, tab = tabOf(item, sonyMedia[id]);
        var drive = drives.filter(function (drive) { return one.path.indexOf(drive.at + "/") === 0; })[0] || drives[0];

        if (drive && !(TOOLS.test(id) && tab === "hidden"))
          drive.apps.push({id: id, name: one.title_name || id, bytes: one.size_bytes || one.app_db_size_bytes || 0, managed: one.managed, path: one.path,
                           image: one.icon_url ? "http://127.0.0.1:10101" + one.icon_url : "none", tab: tab === "hidden" ? startTab(id, item) : tab});
      });
      disk = {step: "ok", drives: drives};
    }).then(null, function (e) {
      log("storage: " + JSON.stringify(e));
      disk = {step: "off"};
    }).then(function () { if (redraw) redraw(); });
  }

  function sum(apps) {
    return apps.reduce(function (all, app) { return all + app.bytes; }, 0);
  }

  function appsOn(drive, tab) {
    return drive.apps.filter(function (app) { return app.tab === tab; }).sort(function (a, b) { return b.bytes - a.bytes; });
  }

  // One drive: the bar, and how much each tab takes. Choosing one opens its apps.
  function driveSide(drive) {
    var rest = Math.max(0, drive.size - drive.free - sum(drive.apps)), parts = Object.keys(TITLES).map(function (tab) {
      return {tab: tab, name: TITLES[tab], bytes: sum(appsOn(drive, tab)), apps: appsOn(drive, tab).length};
    }).concat({tab: "other", name: "Other", bytes: rest});

    return {name: drive.name, drive: drive, parts: parts, rows: parts.map(function (part) {
      return {key: part.tab, dot: HUES[part.tab], name: part.name, right: part.bytes ? size(part.bytes) : "0 MB", press: part.apps && function () {
        pruning = {drive: drive, tab: part.tab, chosen: {}, row: null, step: "list"};
        show("prune");
      }};
    })};
  }

  function chosenApps() {
    return appsOn(pruning.drive, pruning.tab).filter(function (app) { return pruning.chosen[app.id]; });
  }

  function later(ms) {
    return new Promise(function (go) { g.setTimeout(go, ms); });
  }

  function jobDone(id) {
    return ask("games/storage/status", {job_id: id}).then(function (job) {
      if (job.active)
        return later(1000).then(function () { return jobDone(id); });
      if (job.state !== "completed")
        throw {error_reason: job.result_error_reason};
    });
  }

  // Right after files were deleted the mounter looks at everything again and refuses for a moment.
  function unlist(id, tries) {
    return ask("games/uninstall", {title_id: id}, 30000).then(null, function (e) {
      if (e.http === 404)
        return;
      if (e.http !== 409 || tries < 2 || e.error_reason === "game_active")
        throw e;

      return later(2000).then(function () { return unlist(id, tries - 1); });
    });
  }

  // Apps of our store go through our helper, which also knows their older version. The mounter deletes the rest.
  function erase(app, ours) {
    if (ours) {
      var wait = function (job) {
        if (job.id === app.id || job.waiting.indexOf(app.id) >= 0)
          return later(1000).then(function () { return helper("GET", "status"); }).then(wait);
        if (!job.ended[app.id] || job.ended[app.id].why)
          throw {error_reason: (job.ended[app.id] || {}).why};
      };

      return helper("POST", "remove?id=" + app.id).then(wait);
    }

    return (app.managed ? ask("games/delete", {title_id: app.id, confirm: true}, 20000).then(function (job) {
      return job.source_missing ? null : jobDone(job.job_id);
    }) : Promise.resolve()).then(function () { return unlist(app.id, 8); });
  }

  // Delete in an app's own Options menu: the same question as in Storage, about one app.
  // Sony's Delete leaves the folder of a homebrew app, and ShadowMount+ puts it back on the home screen within a minute.
  function bin(id) {
    var work = pruning = {alone: id, step: "look"};

    show("pruneSure");
    diskStart().then(function () {
      var has = function (app) { return app.id === id; }, drive = (disk.drives || []).filter(function (one) { return one.apps.some(has); })[0];

      if (drive) {
        work.drive = drive;
        work.tab = drive.apps.filter(has)[0].tab;
        work.chosen = {};
        work.chosen[id] = true;
      }

      work.step = drive ? "ask" : disk.step === "ok" ? "lost" : "off";
      spared[id] = work.step === "lost";  // nothing can bring it back, so Sony's Delete is the right one

      if (redraw)
        redraw();
    });
  }

  // The library is an app of its own, so after our page nothing is selected anymore and no button works. Then it is the library's tile.
  function ashore() {
    far = false;
    g.setTimeout(function () { if (!front && layers[tile]) layers[tile].focus(); }, FADE_WAIT);
  }

  function homebrew(id) {
    return movable(id) && !sonyMedia[id] && !spared[id] && startTab(id, known[id] || {titleId: id, titleName: ""}) !== "games";
  }

  // Goes on when the page is closed.
  function prune() {
    var list = chosenApps(), work = pruning = {alone: pruning.alone, drive: pruning.drive, tab: pruning.tab, chosen: {}, step: "busy", list: list, at: 0, failed: []};

    helper("GET", "apps").then(function (ours) { return ours.apps; }, function () { return []; }).then(function (ours) {
      return list.reduce(function (before, app, i) {
        return before.then(function () {
          work.at = i;

          if (redraw)
            redraw();

          return erase(app, app.path === "/data/homebrew/" + app.id && ours.some(function (one) { return one.id === app.id && one.ours; }));
        }).then(null, function (e) {
          log("delete " + app.id + ": " + JSON.stringify(e));
          work.failed.push({name: app.name, why: e.error_reason});
        });
      }, Promise.resolve());
    }).then(function () {
      work.step = "done";
      diskStart();
    });
  }

  // The file of a package on a USB drive, after it was installed. When the menu starts again meanwhile, the file just stays.
  function tidy(list, job) {
    jobDone(job).then(function () {
      return list.filter(function (one) { return /^\/mnt\/usb\d\/.+\.pkg$/i.test(one.path); }).reduce(function (before, one) {
        return before.then(function () { return ask("sources/delete", {path: one.path, confirm: true}, 20000); }).then(function (gone) { return jobDone(gone.job_id); });
      }, Promise.resolve());
    }).then(null, function (e) { log("the package stays: " + JSON.stringify(e)); });
  }

  // What is on our pages. A row: picture, name, text, what is on its right, and what it does.
  function pageOf(name, state) {
    var hidden = Object.keys(moved).filter(function (id) { return moved[id] === "hidden" && known[id]; });
    var changed = Object.keys(moved).filter(function (id) { return known[id] && moved[id] !== "hidden" && moved[id] !== startTab(id); });
    var shops = SHOPS.filter(function (id) { return known[id]; }), ours = facts5.ours || {};
    var back = [{name: "OK", press: function () { show(null); }}];
    var toggle = function (id, name, text, more) {
      return {name: name, text: text, on: moved[id] === "on", press: function () { move(id, moved[id] === "on" ? "off" : "on", more); return {}; }};
    };
    // Pressed twice before it happens.
    var twice = function (key, name, again, text, press) {
      return {key: key, name: state.sure === key ? again : name, text: notes[key] || text, press: function () {
        if (state.sure !== key) {
          delete notes[key];
          return {sure: key};
        }

        press();
        return {sure: null};
      }};
    };
    var appRow = function (id, right) {
      return {key: id, image: known[id].icon0PathWithTs, name: known[id].titleName, right: right, press: function () { move(id, "auto"); return {}; }};
    };
    var noHelper = "BetterPS5's helper isn't running. It starts again by itself in a moment.";

    return {
      // How you look at it, what you play, what you get, the space it takes, and looking after it.
      settings: {title: "Settings", rows: [
        {icon: "ps5", name: "PS5 Settings", text: "Network, sound, screen, users and everything else from Sony", press: function () { show(null); sonySettings(); }},
        {icon: "home", name: "Home Screen", opens: "homescreen", press: category("homescreen")},
        {icon: "display_60fps_1080p", name: "Games and Performance", opens: "performance", press: category("performance", caring)},
        {icon: "cart", name: "Store and Installing", opens: "installing", press: category("installing", payloadsStart)},
        {icon: "storage", name: "Storage", opens: "storage", press: category("storage", diskStart)},
        {icon: "system", name: "Backup and Repair", opens: "upkeep", press: category("upkeep")},
        {icon: "information", name: "About BetterPS5", opens: "about", press: category("about", factsStart)}
      ]},
      homescreen: {title: "Home Screen", from: "settings", sides: [
        {name: "Background", text: "The color behind the home screen, the store and Settings. Games keep their own picture.", rows: COLOURS.map(function (one) {
          return {name: one[1], dot: one[2], right: one === colour() ? "Chosen" : "", press: function () { move("background", one === COLOURS[0] ? "auto" : one[0], true); return {}; }};
        })},
        {name: "Moved Apps", text: changed.length ? "You moved these to another tab." : "No app was moved. To move one, press the Options button on it and choose Move to.",
         rows: (changed.length > 1 ? [twice("undo", "Undo all moves", "Press again to undo " + count(changed.length, "move"), "Puts every app back in the tab it started in", function () {
           changed.forEach(function (id, i) { move(id, "auto", i < changed.length - 1); });
         })] : []).concat(changed.map(function (id) { return appRow(id, "Back to " + TITLES[startTab(id)]); }))},
        {name: "Hidden Apps", text: hidden.length ? "These are still installed, just not on the home screen." : "No app is hidden. To hide one, press the Options button on it and choose Hide from Home.",
         rows: hidden.map(function (id) { return appRow(id, "Show in " + TITLES[startTab(id)]); })},
        {name: "System Tools", rows: [toggle("tools", "Show system tools", "Shows ShadowMount+ and Payload Manager with your other apps. BetterPS5 already does their work for you.")]}
      ]},
      performance: {title: "Games and Performance", from: "settings", sides: [
        {name: "FPS Counter", text: care ? undefined : noHelper, rows: !care ? [] : [
          careLine("fps", "Show FPS in games", "How many pictures per second a game shows, in the top right corner. More is smoother.")].concat(care.fps ? [
          careLine("low", "Lowest FPS", "The lowest of the last minute, to see if a game stutters"),
          careLine("heat", "Temperature", "How hot the processor is"),
          careLine("memory", "Memory", "How much memory the game uses"),
          careLine("speed", "Fan speed", "How hard the fan works")] : [])},
        {name: "Cooling", text: care ? undefined : noHelper, rows: !care ? [] : [
          careLine("cool", "Cooler PS5", care.deaf ? "The fan of this PS5 can't be changed." : "The fan works harder. Your PS5 stays cooler, but it is louder.")]}
      ]},
      installing: {title: "Store and Installing", from: "settings", sides: [
        {name: "Store", text: shops.length ? "What the Store button opens. BetterPS5 doesn't check the apps in other stores, and some may not work with it." :
          "What the Store button opens. After you install ProsperoStore or RecompStore, you can choose it here.",
         rows: [{key: "auto", image: ASSETS + "logo.png", name: "BetterPS5", text: "Made for BetterPS5, and part of the home menu"}].concat(shops.map(function (id) {
           return {key: id, image: known[id].icon0PathWithTs, name: known[id].titleName, text: "Opens as its own app"};
         })).map(function (row) {
           row.right = row.key === (otherShop() || "auto") ? "Chosen" : "";
           row.press = function () { move("shop", row.key, true); return {}; };
           return row;
         })},
        {name: "Install from USB", rows: [toggle("tidy", "Delete the file after installing", "Only when the install worked. Games that run from the drive are never touched.", true),
          toggle("filenames", "Show file names", "Shows the file under each name in Install from USB", true)]},
        {name: "Payloads", text: !payloads ? noHelper : payloads.length ? "Small programs that add something to your PS5 until you restart it." :
          "There are no payloads on this PS5. Connect a USB drive with .elf files on it, or add them with Install from USB.", rows: (payloads || []).map(payloadRow)}
      ]},
      payload: name === "payload" && payloadPage(),
      storage: {title: "Storage", from: "settings", sides: disk.step === "ok" ? disk.drives.map(driveSide) :
        [{name: "Console Storage", text: disk.step === "off" ? "BetterPS5 can't reach ShadowMount+, which knows the sizes.\nRestart the PS5 and load BetterPS5 again." : "Looking...", rows: []}]},
      upkeep: {title: "Backup and Repair", from: "settings", sides: [
        {name: "Backup and Restore", rows: [
          {name: "Back up to USB", text: notes.backup || "Saves the BetterPS5 settings: your tabs, hidden apps, background and switches. Not your apps or games.",
           press: function () { return errand("backup", "backup", "Saving...", function () { return "Saved on your USB drive, in the folder BetterPS5-backup."; }); }},
          twice("restore", "Restore from USB", "Press again to restore", "Replaces your BetterPS5 settings with the ones on the drive", function () {
            errand("restore", "restore", "Restoring...", function (answer) { return restored(answer.menu); });
          })]},
        {name: "Help and Repair", text: "To get Sony's own menu back, restart your PS5.", rows: [
          {name: "Save logs to USB", text: notes.logs || "For when you ask someone for help. They contain the names of your apps.",
           press: function () { return errand("logs", "logs", "Saving...", function () { return "Saved on your USB drive, in the folder BetterPS5-logs."; }); }},
          twice("menu", "Restart the home menu", "Press again to restart the home menu", "Takes about half a minute. Until then you see Sony's own menu.", function () {
            errand("menu", "restart?menu", "Restarting...", function () { return "Restarting..."; });
          }),
          twice("store", "Restart the store", "Press again to restart the store", "For when the store or an install hangs. What was being installed has to be started again.", function () {
            errand("store", "restart?store", "Restarting...", function () { return "The store is ready again in about half a minute."; });
          })]}
      ]},
      update: name === "update" && updatePage(),
      about: {title: "About BetterPS5", from: "settings", sides: [
        {name: "Updates", rows: [{name: {offer: "Update to version " + update.version, ready: "Load version " + update.version, downloading: "Downloading version " + update.version}[update.step] || "Look for a new version",
          text: update.now && "You have version " + update.now + ".", press: function () { updateOpen("about", /^(offer|ready|downloading|bad)$/.test(update.step) ? null : "look"); }}]},
        {name: "System Information", text: facts5.ours === null ? noHelper : undefined, rows: [
          ["BetterPS5", ours.version], ["PS5 system software", ours.firmware], ["Console model", ours.model], ["Processor temperature", ours.heat && ours.heat + " \u00b0C"],
          ["Apps in our store", ours.list && "List " + ours.list], ["ShadowMount+", facts5.mounter]].map(function (fact) { return {name: fact[0], value: fact[1] || "..."}; })},
        {name: "Credits", rows: [], text: "BetterPS5 is free, and stands on the work of others:\n\nnexHEN by ItsJokerZz\nZhiThemes by Zhi\nAniketosHEN by Aniketos\nkstuff-ng by EchoStretch\nShadowMount+ by drakmor\nThe homebrew list by darkxex and BlackBearRevived\n\nBetterPS5 isn't made or approved by Sony or by these authors."}
      ]},
      prune: name === "prune" && {title: TITLES[pruning.tab], from: "storage", prune: appsOn(pruning.drive, pruning.tab)},
      pruneSure: name === "pruneSure" && prunePage(),
      usb: name === "usb" && usbPage(),
      missing: {title: (known[missing] || {}).titleName, text: "The files of this app aren't on the PS5.\nIf they are on a USB drive, connect it, wait a moment and try again.",
        rows: back.concat({name: "Open anyway", press: function () { anyway = missing; show(null); open("psgm:play?id=" + missing); }},
          missing && missing === moved.shop ? {name: "Use the BetterPS5 store", press: function () { move("shop", "auto", true); store(); }} : [])},
      store: {title: "Store", rows: []}
    }[name];
  }

  // The question before deleting, and how it goes.
  function prunePage() {
    var alone = pruning.alone, page = {title: "Delete", from: alone ? null : pruning.step === "ask" ? "prune" : "storage"};
    var ok = [{name: "OK", press: function () { corner.row = pruning.tab; show(alone ? null : "storage"); }}];

    if (/^(look|lost|off)$/.test(pruning.step)) {
      page.text = {look: "Looking...", off: "BetterPS5 can't reach ShadowMount+, which has the files of this app.\nRestart the PS5 and load BetterPS5 again.",
        lost: "BetterPS5 couldn't find the files of " + ((known[alone] || {}).titleName || "this app") + ".\nIf they are on a USB drive, connect it and try again.\n\nTo only take it off the home screen, choose Delete there once more."}[pruning.step];
      page.rows = pruning.step === "look" ? [{name: "Close", press: function () { show(null); }}] : ok;
      return page;
    }

    var list = pruning.step === "ask" ? chosenApps() : pruning.list, one = list.length === 1;

    if (pruning.step === "ask") {
      page.text = "Delete " + (one ? list[0].name : count(list.length, pruning.tab === "games" ? "game" : "app")) + "?\nThis frees up about " + size(sum(list)) + (pruning.drive.at === "/user" ? "" : " on your USB drive") + ".\n\n" +
        (pruning.tab === "games" ? "Your saves stay." : "Settings and saves that " + (one ? "the app keeps in its" : "the apps keep in their") + " own folder are deleted too.");
      page.rows = [{name: one ? "Keep it" : "Keep them", press: function () { show(page.from); }}, {name: "Delete", press: function () { prune(); return {}; }}];
    } else if (pruning.step === "busy") {
      page.text = "Deleting " + list[pruning.at].name + (one ? "" : "\n" + (pruning.at + 1) + " of " + list.length) + "\n\nYou can close this page, it goes on.";
      page.rows = [{name: "Close", press: function () { show(null); }}];
    } else {
      page.text = pruning.failed.length ? "Couldn't delete " + pruning.failed.map(function (app) { return app.name; }).join(", ") + ".\n" +
        (pruning.failed.some(function (app) { return app.why === "game_active" || app.why === "open"; }) ? "Close it first, then try again." : "Something else may be using it. Try again in a minute.") : (one ? list[0].name + " is" : "All " + list.length + " are") + " deleted.";
      page.rows = ok;
    }

    return page;
  }

  // ---- Payloads ----
  // Small programs that run next to everything else. Our helper finds, starts and stops them, see store/payloads.h.
  // payloads: what it found, null when it doesn't answer. payload: the one that is open. step: ask, sure, doing, done or failed, and what: start, stop, remove or add.
  var payloads = [], payload = null, CLASH = {
    own: "This is BetterPS5 itself. To use another version, restart your PS5 and load that one.",
    kstuff: "BetterPS5 already started its own kstuff. A second one can crash the PS5.",
    mounter: "BetterPS5 already started ShadowMount+, which does the same. Two at once get in each other's way.",
    menu: "It changes the home menu too. Together with BetterPS5 that can crash the PS5.",
    loader: "It starts other payloads, also ones that clash with BetterPS5."
  };

  function payloadsStart() {
    return helper("GET", "payloads", null, 20000).then(function (answer) {
      payloads = answer.payloads.sort(function (a, b) { return (a.running !== b.running ? b.running : !a.why !== !b.why ? !!a.why : a.where !== b.where ? a.where === "usb" : a.name.toLowerCase() > b.name.toLowerCase()) ? 1 : -1; });
      return answer;
    }, function (e) {
      log("payloads: " + JSON.stringify(e));
      payloads = null;
    }).then(function (answer) { if (redraw) redraw(); return answer; });
  }

  function payloadRow(one) {
    return {key: one.path, image: "none", mark: one.name.charAt(0).toUpperCase(), name: one.name, text: one.version ? "Version " + one.version.replace(/^v(?=\d)/i, "") : undefined, right: one.running ? "Running" : one.where === "usb" ? "On USB drive" : "", press: function () {
      var mine = payload = {one: one, step: "ask"};

      show("payload");
      payloadsStart().then(function () {  // it may have ended since the list was made
        mine.one = (payloads || []).filter(function (other) { return other.path === mine.one.path; })[0] || mine.one;
        redraw();
      });
    }};
  }

  function payloadStep(step, why) {
    payload.step = step;
    payload.why = why;
    redraw();
  }

  function payloadDo(what) {
    var mine = payload, one = mine.one;

    // Starting takes a few seconds, and only then the helper can tell if it is still running.
    var wait = function (tries) {
      return later(1000).then(payloadsStart).then(function (answer) {
        if (answer && answer.starting === one.path && tries > 1)
          return wait(tries - 1);
        if (!answer || answer.starting === one.path || answer.failed === one.path)
          return "failed";

        one = mine.one = answer.payloads.filter(function (other) { return other.path === one.path; })[0] || one;
      });
    };

    mine.what = what;
    payloadStep("doing");
    helper("POST", "payload/" + what, {path: one.path}, 60000).then(function (answer) { return !answer.ok ? answer.why : what === "start" ? wait(20) : payloadsStart().then(function () {}); }, function (e) {
      log("payload " + what + ": " + JSON.stringify(e));
      return "helper";
    }).then(function (why) {
      if (payload === mine)
        payloadStep(why ? "failed" : "done", why);
    });
  }

  function payloadPage() {
    var one = payload.one, usbDrive = one.where === "usb", act = function (name, what) { return {name: name, press: function () { payloadDo(what); }}; };
    var back = {name: "OK", press: function () { show("installing"); }}, page = {title: one.name, from: "installing", rows: [back]};
    var remove = {name: "Delete", press: function () { payloadStep("sure"); }}, stays = "\n\nSome payloads change the PS5 when they start. That only goes away after a restart.";

    if (payload.step === "sure") {
      page.text = "Delete " + one.name + " from this PS5?" + (one.running ? "\nIt keeps running until you restart the PS5." : "") + (/\/pldmgr\//.test(one.path) ? "\nIt will be gone from Payload Manager too." : "");
      page.rows = [{name: "Keep it", press: function () { payloadStep("ask"); }}, act("Delete", "remove")];
    } else if (payload.step === "doing") {
      page.text = {start: "Starting ", stop: "Stopping ", remove: "Deleting ", add: "Copying "}[payload.what] + one.name + "...";
    } else if (payload.step === "done") {
      page.text = one.name + {start: one.running ? " is running." : " started and has already ended. Many payloads only run for a moment.", stop: " is stopped." + stays, remove: " is deleted.", add: " is on your PS5 now. You don't need the USB drive for it any more."}[payload.what];
    } else if (payload.step === "failed") {
      page.text = CLASH[payload.why] || {
        helper: "BetterPS5's helper doesn't answer. Try again in a minute.",
        gone: "The file isn't there any more. If it is on a USB drive, connect it and try again.",
        busy: "Another payload is just starting. Try again in a moment.",
        space: "There isn't enough space on this PS5.",
        full: "The file couldn't be written or deleted.",
        stuck: one.name + " doesn't stop. Restart your PS5 to end it."
      }[payload.why] || one.name + " couldn't be started. The file may be damaged, or it isn't made for this PS5.";
    } else if (one.why) {
      page.text = "BetterPS5 doesn't start this one.\n" + CLASH[one.why];
      page.rows = usbDrive ? [back] : [back, remove];
    } else {
      page.text = (one.running ? one.name + " is running." + stays : "Only start payloads you trust. BetterPS5 doesn't check them, and they can change anything on your PS5.");
      page.rows = [one.running ? act("Stop", "stop") : act("Start", "start"), usbDrive ? act("Copy to this PS5", "add") : remove];
    }

    return page;
  }

  function startTab(id, item) {
    var was = moved[id], tab;

    delete moved[id];
    tab = tabOf(item || known[id], sonyMedia[id]);
    moved[id] = was;
    return TITLES[tab] ? tab : "homebrew";
  }

  // One line of a page, made of Sony's own parts: the same frame, separators and sounds as in Settings.
  function Line(props) {
    var row = props.row, h = React.createElement, item = native.MenuListItemPS;
    var line = {style: {flex: 1}, label: row.name, description: row.text, showSeparator: true,
                iconSource: row.icon && (native.IconPS.getImageProps({iconId: row.icon}) || {}).source};

    // Something to read, or a part of a drive: like the lines of Sony's Storage.
    if (row.value !== undefined || row.dot) {
      var inside = h(native.View, {focusable: !!row.dot, accessibilityLabel: row.name + (row.value || row.right ? ", " + (row.value || row.right) : ""), onPress: props.onPress, style: {flexDirection: "row", alignItems: "center", height: 98, paddingLeft: 16, paddingRight: 16}},
        row.dot ? h(native.View, {style: {width: 36, height: 36, borderRadius: 18, marginLeft: 8, marginRight: 32, backgroundColor: row.dot}}) : null,
        h(native.View, {style: {flex: 1}}, words(row.name, 30, null, 1)), words(row.value || row.right, 24, {color: DIM}));

      return row.dot ? h(native.FocusLayerPS, {ref: props.at, onHighlight: props.onHighlight, focusCustomSettings: {focusStyle: "listItem"}}, inside) :
        h(native.View, {style: {borderBottomWidth: 1, borderColor: "rgba(255,255,255,0.12)"}}, inside);
    }

    if (row.image)
      // Our own line: Sony's (ContentListItemPS) has no setting for a bigger name.
      return h(native.FocusLayerPS, {ref: props.at, onHighlight: props.onHighlight, focusCustomSettings: {focusStyle: "listItem"}},
        h(native.View, {focusable: true, accessibilityLabel: row.name + (row.label ? ", " + row.label : "") + (row.right ? ", " + row.right : ""), onPress: props.onPress, style: {flexDirection: "row", alignItems: "center", minHeight: 112, paddingLeft: 24, paddingRight: 24}},
          row.ticked === undefined ? null : h(native.View, {style: {width: 40, height: 40, borderRadius: 6, marginRight: 24, backgroundColor: row.ticked ? "#ffffff" : "rgba(255,255,255,0.24)", alignItems: "center", justifyContent: "center"}},
            row.ticked ? icon("done_checked", 32, {tintColor: "#141414"}) : null),
          row.mark ? h(native.View, {style: {width: 72, height: 72, borderRadius: 8, marginRight: 24, backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center"}}, words(row.mark, 36)) :
          h(native.Image, {source: row.image === "none" ? undefined : {uri: /^http/.test(row.image) ? row.image : "file://" + String(row.image).split("?")[0]}, style: {width: 72, height: 72, borderRadius: 8, marginRight: 24, backgroundColor: "rgba(255,255,255,0.06)"}}),
          h(native.View, {style: {flex: 1, marginRight: 32}}, words(row.name, 36, null, 1), row.text ? words(row.text, 24, {color: DIM}, 1) : null),
          row.label ? words(row.label, 24, {color: DIM, width: 150}) : null,
          words(row.right, 24, row.label ? {color: DIM, width: 300, textAlign: "right"} : {color: DIM})));

    if (row.on === undefined)
      line.onPress = props.onPress;
    else {
      line.value = row.on;
      line.onValueChange = props.onPress;
    }

    return h(native.FocusLayerPS, {ref: props.at, onHighlight: props.onHighlight, style: {flexDirection: "row", minHeight: 98, alignItems: "center"}, focusCustomSettings: {focusStyle: "listItem"}},
      h(row.on === undefined ? item.Button : item.Switch, line));
  }

  function aimAt(layer) {
    if (layer && typeof layer.focus === "function")
      layer.focus();
  }

  // We choose the next line ourselves (onPressOf), and then Sony's list doesn't scroll along: the line you are on stays below the screen.
  // high: one line, seen: what fits. In Settings every line counts as 112, which is right for those with a picture. Only they make long lists.
  function follow(list, i, count, high, seen) {
    if (list)
      list.scrollTo({y: Math.max(0, Math.min((i - 3) * high, count * high - seen)), animated: true});
  }

  // Calls what is given on a press, also while the button is held, and keeps the PS5 from choosing a neighbour itself.
  function onPressOf(go) {
    return function (event) {
      if (!event || event.keyEventType !== "Up")
        go();

      return false;
    };
  }

  // A drive's bar, as in Sony's Storage.
  function Space(props) {
    var h = React.createElement, drive = props.drive, wide = props.width;

    return h(native.View, {style: {width: wide, marginBottom: 40}},
      h(native.View, {style: {flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end"}}, words(props.name, props.small ? 24 : 30), props.small ? null : words("Size: " + size(drive.size), 24)),
      h(native.View, {style: {flexDirection: "row", height: 8, marginTop: 10, borderRadius: 4, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.16)"}}, props.parts ? props.parts.map(function (part) {
        return h(native.View, {key: part.tab, style: {height: 8, width: part.bytes ? Math.max(2, wide * part.bytes / drive.size) : 0, backgroundColor: HUES[part.tab]}});
      }) : h(native.View, {style: {height: 8, width: wide * (1 - drive.free / drive.size), backgroundColor: "rgba(255,255,255,0.72)"}})),
      words((props.small ? "Available: " : "Free space: ") + size(drive.free), 24, {marginTop: 10, textAlign: "right"}));
  }

  // A category: its groups on the left, and the lines of the group you are on at once on the right.
  function Sides(props) {
    var h = React.createElement, sides = props.sides, groups = React.useRef([]), lines = React.useRef({}), list = React.useRef(null), fresh = React.useRef(true);
    var at = Math.max(0, sides.map(function (side) { return side.name; }).indexOf(corner.side)), side = sides[at];
    var keys = side.rows.filter(function (row) { return row.press; }).map(function (row) { return row.key || row.name; });

    function left() {
      corner.row = null;
      aimAt(groups.current[at]);
    }

    function line(key) {
      if (key !== undefined)
        aimAt(lines.current[key]);
    }

    leaveSide = function () {
      if (corner.row === null)
        return false;

      left();
      return true;
    };

    // Where you are when the page opens, and when the line you were on is gone.
    React.useEffect(function () {
      if (corner.row === null)
        left();
      else if (!keys.length)
        left();
      else if (fresh.current || keys.indexOf(corner.row) < 0)
        line(keys.indexOf(corner.row) < 0 ? keys[0] : corner.row);

      fresh.current = false;
    }, [side.name, keys.join()]);

    return h(React.Fragment, null,
      h(native.View, {style: {position: "absolute", left: 170, top: 182, width: 392}}, sides.map(function (one, i) {
        return h(native.FocusLayerPS, {key: one.name, ref: function (layer) { groups.current[i] = layer; }, focusCustomSettings: {focusStyle: "listItem"}},
          h(native.View, {focusable: true, accessibilityLabel: one.name, style: {height: 104, paddingLeft: 26, paddingRight: 12, justifyContent: "center", opacity: corner.row !== null && i !== at ? 0.32 : 1},
            onFocus: function () {
              if (corner.side === one.name && corner.row === null)
                return;

              corner = {side: one.name, row: null};
              redraw();
            },
            onPress: function () { line(keys[0]); }, onRightKeyDown: onPressOf(function () { line(keys[0]); }), onLeftKeyDown: onPressOf(function () {}),
            onUpKeyDown: onPressOf(function () { aimAt(groups.current[i - 1]); }), onDownKeyDown: onPressOf(function () { aimAt(groups.current[i + 1]); })}, words(one.name, 30, null, 1)));
      })),
      h(native.View, {key: side.name, onLeftKeyDown: onPressOf(left), style: {position: "absolute", left: 656, top: 186, width: 1092, height: 894}},
        side.drive ? h(Space, {drive: side.drive, name: side.name, parts: side.parts, width: 1092}) : null,
        side.text ? words(side.text, 24, {color: DIM, marginBottom: 28}) : null,
        h(native.ScrollView, {ref: list, focusable: false, style: {width: 1092, flex: 1}}, side.rows.map(function (row) {
          var key = row.key || row.name, i = keys.indexOf(key);

          // Explicit neighbours: the nearest thing below can be a group on the left.
          return h(native.View, {key: key, onUpKeyDown: onPressOf(function () { line(keys[i - 1]); }), onDownKeyDown: onPressOf(function () { line(keys[i + 1]); })},
            h(Line, {row: row, at: function (layer) { lines.current[key] = layer; }, onPress: function () { if (row.press) props.press(row); }, onHighlight: function () {
              if (row.image)
                follow(list.current, i, keys.length, 112, 784);

              if (corner.row === key)
                return;

              corner = {side: side.name, row: key};
              redraw();
            }}));
        }))));
  }

  // The apps of one tab on one drive, to choose what to delete.
  function Prune(props) {
    var h = React.createElement, lines = React.useRef({}), list = React.useRef(null), button = React.useRef(null), apps = props.apps, picked = apps.filter(function (app) { return pruning.chosen[app.id]; });

    function line(i) {
      if (apps[i])
        aimAt(lines.current[apps[i].id]);
    }

    React.useEffect(function () {
      line(Math.max(0, apps.map(function (app) { return app.id; }).indexOf(pruning.row)));
    }, []);

    return h(React.Fragment, null,
      words("Choose what to delete. " + (pruning.tab === "games" ? "Your saves stay." : "Settings and saves that an app keeps in its own folder are deleted too."), 30, {position: "absolute", left: 172, top: 186, width: 1576}),
      h(native.ScrollView, {ref: list, focusable: false, style: {position: "absolute", left: 168, top: 290, width: 1016, height: 790}}, apps.map(function (app, i) {
        return h(native.View, {key: app.id, onUpKeyDown: onPressOf(function () { line(i - 1); }), onDownKeyDown: onPressOf(function () { line(i + 1); }), onLeftKeyDown: onPressOf(function () {}), onRightKeyDown: onPressOf(function () { aimAt(button.current); })},
          h(Line, {row: {name: app.name, image: app.image, right: size(app.bytes), ticked: !!pruning.chosen[app.id]}, at: function (layer) { lines.current[app.id] = layer; }, onHighlight: function () { pruning.row = app.id; follow(list.current, i, apps.length, 112, 784); },
                   onPress: function () { pruning.chosen[app.id] = !pruning.chosen[app.id]; redraw(); }}));
      })),
      h(native.View, {style: {position: "absolute", left: 1272, top: 300, width: 476}}, h(Space, {drive: pruning.drive, name: pruning.drive.name, width: 476, small: true})),
      words("Selected: " + (picked.length ? size(sum(picked)) : "0 MB"), 24, {position: "absolute", left: 1272, top: 836, width: 476, textAlign: "center"}),
      h(native.View, {onLeftKeyDown: onPressOf(function () { aimAt(lines.current[pruning.row]); }), onUpKeyDown: onPressOf(function () {}), style: {position: "absolute", left: 1318, top: 900, opacity: picked.length ? 1 : 0.32}},
        h(native.FocusLayerPS, {ref: button}, h(native.Button, {title: "Delete", style: {width: 384, height: 72}, onPress: function () {
          if (!picked.length)
            return;

          pruning.step = "ask";
          show("pruneSure");
        }}))));
  }

  // Behind our pages is our own background. The home screen fades out in front of it.
  function backdrop(on) {
    plain = on;

    if (veil)
      native.Animated.timing(veil, {toValue: on ? 0 : 1, duration: on ? FADE_IN : FADE_OUT, delay: FADE_WAIT, useNativeDriver: true}).start();

    if (paint && (on || picture))
      paint(on ? {uri: ""} : picture);

    if (play && music)
      play(on ? null : music);
  }

  // Our background instead of every standard one of Sony's. An app's own picture stays, and if that can't be loaded ours comes too.
  function background(scene) {
    swap(scene, "setBackground", function (original) {
      paint = function (image) {
        var standard = image && (image.uri === "" || STANDARD.test(image.uri)), next = copy(image);

        if (next.fallbackUri)
          next.fallbackUri = backgroundFile();

        original.call(scene, standard ? {type: "Fade", uri: backgroundFile(), basemat: "None"} : next);  // basemat: Sony's dark shade over it
        lit = !!standard;

        if (light)
          light();
      };
      return function (image) {
        picture = image;

        if (!plain)
          paint(image);
      };
    });

    // The music of the game you are on. null: none.
    swap(scene, "setSystemBgm", function (original) {
      play = function (song) { return original.call(scene, song); };
      return function (song) {
        music = song;

        if (!plain)
          return play(song);
      };
    });
  }

  // Sony's own Settings is another app. There we only change the background, and it stands still.
  // Only when the app is open and settled: ZhiThemes found that doing it while the app starts crashes the menu.
  var room = {};

  function sonySettingsLight(exports) {
    if (room.on)
      return;

    room.scene = room.scene || exports.SceneControl;
    room.app = room.app || exports.AppState;

    if (!room.scene || !room.app)
      return;

    room.on = true;

    function later() {
      clearTimeout(room.timer);
      room.timer = setTimeout(function () {
        if (room.app.currentState && room.app.currentState !== "active")
          return;

        try { room.scene.setBackground({type: "Fade", uri: backgroundFile(), basemat: "None"}); log("settings light ok"); } catch (e) { log("settings light: " + e); }
      }, 500);
    }

    room.app.addEventListener("change", function (now) { if (now === "active") later(); });
    later();
  }

  // The moving light: one picture of a ray, three times, turning slowly around the lamp in the top left. size, from and to (degrees), seconds one way.
  var RAYS = [[2700, 6, 17, 13], [3300, 32, 45, 19], [3000, 54, 64, 16]];

  function Light() {
    var state = React.useState(0), awake = React.useState(true), shown = React.useRef(null), turns = React.useRef(null), h = React.createElement;

    light = function () { state[1](function (n) { return n + 1; }); };

    if (!shown.current) {
      shown.current = new native.Animated.Value(0);
      turns.current = RAYS.map(function () { return new native.Animated.Value(0); });
    }

    // Stands still while a game or an app is in front.
    React.useEffect(function () {
      native.AppState.addEventListener("change", function (now) { awake[1](now === "active"); });
    }, []);

    React.useEffect(function () {
      var A = native.Animated, loops = [];

      A.timing(shown.current, {toValue: lit ? 1 : 0, duration: lit ? FADE_IN : 300, useNativeDriver: true}).start();  // gone before a game's picture is there, that takes 380

      if (lit && awake[0])
        loops = RAYS.map(function (ray, i) {
          var way = function (to) { return A.timing(turns.current[i], {toValue: to, duration: ray[3] * 1000, useNativeDriver: true}); };

          return A.loop(A.sequence([way(1), way(0)]));
        });

      loops.forEach(function (loop) { loop.start(); });
      return function () { loops.forEach(function (loop) { loop.stop(); }); };
    }, [lit, awake[0]]);

    return h(native.Animated.View, {style: {position: "absolute", top: 0, left: 0, width: 1920, height: 1080, overflow: "hidden", opacity: shown.current}}, RAYS.map(function (ray, i) {
      var turn = turns.current[i];

      return h(native.Animated.View, {key: i, style: {position: "absolute", left: 230 - ray[0] / 2, top: -160 - ray[0] / 2, width: ray[0], height: ray[0],
        opacity: turn.interpolate({inputRange: [0, 1], outputRange: i % 2 ? [0.55, 1] : [1, 0.45]}),
        transform: [{rotate: turn.interpolate({inputRange: [0, 1], outputRange: [-ray[1] + "deg", -ray[2] + "deg"]})}]}},
        h(native.Image, {source: {uri: BEAM}, style: {width: ray[0], height: ray[0], tintColor: colour()[2]}}));
    }));
  }

  function Lit(props) {
    return React.createElement(React.Fragment, null, React.createElement(Light), props.children);
  }

  // Our own fades: from one page to another, and on closing, because with the window's own the text was gone after about 100 ms. The store page doesn't have that, cause not found.
  function Fade(props) {
    var shown = React.useRef(null), first = React.useRef(true);

    if (!shown.current)
      shown.current = new native.Animated.Value(props.from ? 0 : 1);

    React.useEffect(function () {
      if (props.from || !first.current)
        native.Animated.timing(shown.current, {toValue: props.leaves ? 0 : 1, duration: props.box ? (props.leaves ? 300 : 250) : props.leaves ? FADE_OUT : FADE_IN, delay: FADE_WAIT, useNativeDriver: true}).start();

      first.current = false;
    }, [props.leaves]);
    return React.createElement(native.Animated.View, {style: {width: 1920, height: 1080, opacity: shown.current}}, props.children);
  }

  // Our pages lie over the home screen, in the same kind of window as Sony's profile menu.
  function Pages(props) {
    var name = React.useState(null), state = React.useState({}), list = React.useRef(null), cameBy = React.useRef(null), from = React.useRef(null), h = React.createElement;
    var leaving = React.useRef(null), at = name[0] || leaving.current;  // the page stays until the window has faded out
    var page = at && pageOf(at, state[0]), rows = page && page.rows ? page.rows.length : 0;
    var message = rows > 0 && rows < 3 && !page.rows[0].text && !page.rows[0].image;  // only something to read, and a button or two

    show = function (next, id) { if (next === "installing" && front === "payload") payloadsStart(); missing = id || missing; watching += next === "usb" || next === "store" ? 0 : 1; state[1]({}); name[1](next); if (!next && far) ashore(); };
    redraw = function () { state[1]({}); };
    front = name[0];

    // Is there a new BetterPS5? When the menu starts, when you come back to it, and every 10 minutes.
    React.useEffect(function () {
      var often = function () { updateOffer(); g.setTimeout(often, 600000); };

      g.setTimeout(often, 15000);
      native.AppState.addEventListener("change", function (now) { if (now === "active") updateOffer(); });
    }, []);

    // Without this the PS5 closes the whole window on Circle, also when it should only go back one page.
    function back(event) {
      if (event && event.keyEventType === "Down") {
        if (name[0] === "store")
          shopBack();
        else if (!page.sides || !leaveSide())
          show(page.from || null);
      }

      return false;
    }

    function key(press) {
      return function (event) {
        if (event && event.keyEventType === "Down")
          press();

        return false;
      };
    }

    // The line you were on is gone after another page opens or an app leaves the list.
    React.useEffect(function () {
      var line = name[0] && page.rows && page.rows.some(function (row) { return row.opens === from.current; }) ? cameBy.current : list.current;

      if (name[0] && !page.sides && !page.prune)  // those look after themselves
        aimAt(line);

      from.current = name[0];
      leaving.current = at;

      if (!name[0] && at)
        setTimeout(function () {
          if (from.current)
            return;

          leaving.current = null;
          redraw();
        }, FADE_WAIT + FADE_OUT);
    }, [name[0], rows, message && page.rows.map(function (row) { return row.name; }).join()]);

    var own = !!name[0] && !page.box;  // behind a small window the home screen stays

    React.useEffect(function () {
      if (own !== plain)
        backdrop(own);
    }, [own]);

    var buttons = message && page.rows.map(function (row, i) {
      return h(native.Button, {key: row.name, title: row.name, onPress: function () { return name[0] && row.press(); }, style: {width: 384, height: 72, marginLeft: i ? 32 : 0}});
    });
    var news = page && page.news ? h(native.Text, {style: {alignSelf: "center", marginTop: 32, fontSize: 27, lineHeight: 38, color: "#ffffff"}}, page.news) : null;  // a list, so its lines start below each other
    var bar = !page || page.bar === undefined ? null : h(native.View, {style: {alignSelf: "center", marginTop: 48, width: 880, height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.16)"}},
      h(native.View, {style: {width: 880 * Math.min(1, page.bar), height: 8, borderRadius: 4, backgroundColor: "#ffffff"}}));

    return h(React.Fragment, null, props.children, h(native.Modal, {
      visible: !!name[0] || !!at && at !== "store", onRequestClose: function () { show(null); }, style: {flex: 1, top: 0, left: 0}, testID: "betterps5-pages", dimBackground: false,
      sceneFocusable: !!name[0],  // buttons go to the home screen again while the page still fades out
     
      animationType: {show: {duration: FADE_IN, delay: 0, type: "easeOutBlastPS"}, hide: {duration: at === "store" ? FADE_OUT : 100, delay: 0, type: "linear"}}
    }, at === "store" ? h(native.View, {onBackKeyDown: back, onLKeyDown: key(function () { shopTurn(-1); }), onRKeyDown: key(function () { shopTurn(1); }),
                                              onSquareKeyDown: key(function () { if (aimed && !aimed.apps) shopAct(aimed); }), style: {width: 1920, height: 1080}}, h(Shop)) : page ? h(native.View, {onBackKeyDown: back, style: {width: 1920, height: 1080}}, h(Fade, {key: at, from: from.current, leaves: !name[0], box: page.box}, page.box ? h(native.View, {style: {width: 1920, height: 1080, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.6)"}},
      h(native.View, {style: {width: 1072, padding: 64, borderRadius: 16, alignItems: "center", backgroundColor: "rgb(17,20,26)"}},
        h(native.Text, {style: {fontSize: 36, color: "#ffffff", marginBottom: 32}}, page.title),
        h(native.Text, {style: {fontSize: 27, lineHeight: 38, color: "#ffffff", textAlign: "center"}}, page.text), news, bar,
        h(native.FocusLayerPS, {ref: list, name: "betterps5-rows", key: at, style: {flexDirection: "row", marginTop: 56}}, buttons))) : h(React.Fragment, null,
      h(native.Text, {style: {position: "absolute", left: 96, top: 71, fontSize: 45, color: "#ffffff"}}, page.title),
      message ? h(native.View, {style: {position: "absolute", left: 304, top: 170, width: 1312, height: 696, justifyContent: "center"}},
        h(native.Text, {style: {fontSize: 30, lineHeight: 42, color: "#ffffff", textAlign: "center"}}, page.text), news, bar) : null,
      message ? h(native.FocusLayerPS, {ref: list, name: "betterps5-rows", key: at, style: {position: "absolute", left: 976 - 208 * rows, top: 918, flexDirection: "row"}}, buttons) : null,
      page.sides ? h(Sides, {sides: page.sides, press: function (row) {
        var next = name[0] && row.press();

        if (next)
          state[1](next);
      }}) : page.prune ? h(Prune, {apps: page.prune}) : message ? null : h(native.ScrollView, {style: {position: "absolute", left: 304, top: 186, width: 1312, height: 894}},
        page.text ? h(native.Text, {style: {fontSize: 24, color: "rgba(255,255,255,0.72)", marginBottom: 32}}, page.text) : null,
        h(native.FocusLayerPS, {ref: list, name: "betterps5-rows", key: at}, page.rows.map(function (row) {
          return h(Line, {key: row.key || row.name.replace(/\d+/, ""), at: row.opens && row.opens === from.current ? cameBy : undefined, row: row, onPress: function () {
            var next = name[0] && row.press();  // not while it fades out

            if (next)
              state[1](next);
          }});
        })))))) : null));
  }

  function element(type, props) {
    var pages = topBar(props);

    // Sony hands the same style on to an inner part. That one gets a copy, or the light is drawn twice.
    if (homeStyle && [].concat(props.style).indexOf(homeStyle) >= 0) {
      props.style = [].concat(props.style).map(function (one) { return one === homeStyle ? copy(one) : one; });
      return [Lit, {}];
    }

    // The Options menu ends at the bottom of the tile instead of running off the screen. The values are the ones Sony uses in the game page.
    if (Array.isArray(props.contextItems) && Array.isArray(props.globalItems) && !props.menuStyle) {
      props.menuStyle = {menuPosition: "right", verticalAlign: "bottom", collision: "fit"};
      ok("menu place");
    }

    if (pages)
      return pages;

    directions(props);

    // Sony hands the same settings on to a part inside this one, which has the name by then.
    if (React && props.testID === "experience-switcher-focus-layer" && props.focusCustomSettings && props.name !== PAGE) {
      ok("play to tiles");
      return [Area, {type: type, inside: props}];
    }

    if (hubMargin !== null && "HubCache" in props && props.hubStyles && typeof props.marginTop === "number")
      props.marginTop = hubMargin;

    if (pageUp && "hubUrl" in props && "focusLayerName" in props && props.style) {
      if (props.isHubFocused || within === props.hubUrl)
        within = props.isHubFocused ? props.hubUrl : null;

      // The library's grid starts too high to fit above the tiles, so it waits below them until you go down to it.
      if (props.isHubFocused || !/^pslibraryhub:/.test(props.hubUrl))
        props.style = [props.style, {top: pageUp}];

      ok("game page place");

      if (/^psmedia(gallery)?hub:/.test(props.hubUrl)) {
        ok("media page place");
        return [native.View, {style: {transform: [{translateY: -PLAY_UP}]}}];
      }
    }

    // Sony's small name next to the tile only repeats the page's big one. The libraries have no big one.
    if (native && "animatedStyles" in props && "index" in props && props.experience && !/^NPXS/.test(props.experience.id)) {
      ok("small name");
      return [native.View, {pointerEvents: "none", style: {position: "absolute", left: 0, top: 0, right: 0, bottom: 0, opacity: 0}}];
    }

    if (props.focusable === true && typeof props.name === "string" && props.name.indexOf("space-switcher-") === 0) {
      var look = props.children && props.children.props && props.children.props.style;

      if (Array.isArray(look) && !look[1])  // the second style is the faded one of the other tabs
        selected = props.name.slice(15);
    }
  }

  function elements(exports) {
    if (typeof exports.jsx !== "function" || !("Fragment" in exports))
      return;

    ["jsx", "jsxs"].forEach(function (name) {
      swap(exports, name, function (original) {
        return function (type, props, key) {
          var around = null;

          if (props && typeof props === "object")
            try { around = ({home: element, page: hubElement, media: buttons, library: libraryElement})[APP](type, props); } catch (e) {}

          var made = original.apply(this, arguments);

          if (!around)
            return made;

          around[1].children = made;
          return original.call(this, around[0], around[1], key);
        };
      });
    });
  }

  function tabs(exports) {
    var ids = exports.spaceIds;

    if (Array.isArray(ids) && ids.indexOf("game") >= 0 && ids.indexOf("media") >= 0) {
      spaces = ids;

      if (ids.indexOf(SPACE.homebrew) < 0) {
        ids.splice(ids.indexOf("game") + 1, 0, SPACE.homebrew);
        ids.push(SPACE.emulators);
      }

      ok("tabs", ids.join(","));
    }

    [exports.textBySpaceId, exports.accessibilityLabelsBySpaceId].forEach(function (names) {
      if (names && typeof names === "object" && "game" in names) {
        for (var id in NAMES)
          names[id] = NAMES[id];

        ok("tab names");
      }
    });
  }

  // The Options menu of a tile: without what does nothing on a jailbroken PS5, with our two items, Delete last.
  function optionItems(items, id) {
    var item = function (name, label, tab, inside) {
      return {id: "betterps5-" + name, label: label, disabled: false, actionId: undefined,
              actionUrl: tab && MOVE + id + "," + tab, subItems: inside};
    };
    var kept = items.filter(function (entry) { return entry && !USELESS.test(entry.id); });
    var isDelete = function (entry) { return /^MENU_ID_APPLICATION_(MULTI_)?DELETE$/.test(entry.id); };
    var here = Object.keys(SPACE).filter(function (tab) { return SPACE[tab] === selected; })[0];
    var others = Object.keys(SPACE).filter(function (tab) { return tab !== here; });
    var ours = !movable(id) ? [] : [
      item("move", "Move to...", null, others.map(function (tab) { return item(tab, TITLES[tab], tab); })),
      item("hide", "Hide from Home", "hidden")
    ];

    return kept.filter(function (entry) { return !isDelete(entry); }).concat(ours, kept.filter(isDelete).map(function (entry) {
      return mounted(id) && homebrew(id) ? {id: "betterps5-delete", label: entry.label, disabled: false, actionId: undefined, actionUrl: BIN + id} : entry;
    }));
  }

  function place(id, tab, more) {
    if (tab === "auto")
      delete moved[id];
    else
      moved[id] = tab;

    if (id === "background") {
      if (paint && (plain || picture))
        paint(plain ? {uri: ""} : picture);

      return;
    }

    if (APP === "library" || more)
      return;

    stale = true;

    // What the menu hears when an app changes, so it asks for its rows again.
    try {
      native.DeviceEventEmitter.emit("onDatabaseEventVshNMDatabaseEventModule", {name: "OnDbUpdated", data: {
        DbPath: "/priv/mms/app.db", TableName: "tbl_iconinfo_" + ("0000000000" + user).slice(-10), eventType: "update", titleId: id === "tools" ? GALLERY : id}});
    } catch (e) {
      log("refresh failed: " + e);
    }
  }

  // A tab, "hidden", or "auto" for the one it started in. more: another one follows, so wait with the refresh.
  function move(id, tab, more) {
    g.console.log("[nexHEN] BetterPS5 move " + id + " " + tab);  // the engine reads this line and keeps it in tabs.json
    place(id, tab, more);
    tell(APP === "library" ? "home" : "library", {move: [id, tab]});
    freshen();
  }

  // A library keeps its list as long as its tile is selected. The engine reads this line and loads the library app again.
  // Not while you are in it, that would take it away: after a move in there, home does it when you are back on a tile.
  function freshen() {
    if (!stale)
      return;

    stale = false;
    g.console.log("[nexHEN] BetterPS5 library");
  }

  // An open library only asks for its list again when its sort changes, so turn it around and back before anything is drawn.
  function reshelf(space) {
    var menu = sorts[space], now = menu && menu.selectedSort && menu.selectedSort.value;

    if (!now)
      return;

    menu.onSortChange({value: {fieldName: now.fieldName, direction: now.direction === "sort.asc" ? "sort.desc" : "sort.asc"}});
    sorts[space].onSortChange({value: now});  // not menu: it was drawn again, and the old one still thinks nothing changed
  }

  function movable(id) {
    return /^[A-Z]{4}\d{5}$/.test(id) && !/^NPXS/.test(id);
  }

  // Two libraries can be open at once, so what is drawn asks its own page.
  function shelfSpace() {
    var page = React && shelfPage && React.useContext(shelfPage);

    return page && page.queryParams ? page.queryParams.space : opened;
  }

  // Sony's says "Go to PS Store".
  function emptyShelf(props) {
    var own = props.noItemsEmptyOptions;

    if (!own || own.locationSceneName !== "games:installed empty")
      return;

    var space = shelfSpace(), tab = Object.keys(SPACE).filter(function (one) { return SPACE[one] === space; })[0] || "games";

    own = copy(own);
    own.headerText = "No " + TITLES[tab] + " Installed";
    own.mainText = "What you install or move to this tab appears here.";
    own.buttonLabel = "Open the Store";
    own.onPressMainButton = function () { tell("home", {shop: tab === "homebrew" ? "tools" : tab}); };
    props.noItemsEmptyOptions = own;
    ok("empty library");
  }

  // The Game Library builds its menu from finished parts and has no menu inside a menu, so each tab gets its own line.
  function libraryElement(type, props) {
    if (props.value && props.value.queryParams) {
      opened = props.value.queryParams.space || opened;
      shelfPage = type._context || shelfPage;
    }

    emptyShelf(props);

    // The Media Library has one too, only no button for it.
    if (/^installed(_media)?_grid$/.test(props.name) && props.sortFilter)
      sorts[shelfSpace()] = props.sortFilter;

    // Only with a PSN account: Your Collection and the like have every app of the account, not those of our tab.
    if (props.navType && props.defaultTab === "installed" && Array.isArray(props.children) && NAMES[shelfSpace()])
      props.children = props.children.filter(function (one) { return !one || !one.props || one.props.name === "installed"; });

    if (props.testID === "Tile" && typeof props.name === "string" && typeof props.onFocus === "function") {
      var name1 = props.name, onFocus = props.onFocus;

      props.onFocus = function () {
        shelf = name1;
        return onFocus.apply(this, arguments);
      };
    }

    // The Game Library's menu says which app it is for. The App Library's doesn't, so there it is the tile you are on.
    var items = props.contextItems, inMedia = !props.titleId, id = String(props.titleId || (props.open && shelf)).replace(/_\d+$/, "");

    if (!Array.isArray(items) || items.some(function (item) { return item && /^betterps5-/.test(item.key); }))
      return;

    var name = function (item) { return String(item && item.key).replace(/-\d+$/, ""); }, space = shelfSpace();

    // The sort menu comes by here too.
    if (!items.some(function (item) { return /^MENU_ID_/.test(name(item)); }))
      return;

    var like = items.filter(function (item) { return item && item.props && "label" in item.props && typeof item.props.onPress === "function"; })[0];
    var kept = items.filter(function (item) { return item && !USELESS.test(name(item)); });
    var isDelete = function (item) { return /^MENU_ID_APPLICATION_(MULTI_)?DELETE$/.test(name(item)); };
    var here = tabOf(known[id] || {titleId: id, titleName: ""}, inMedia);
    var ours = !React || !like || !movable(id) ? [] : Object.keys(SPACE).concat("hidden").filter(function (tab) {
      return tab !== here;
    }).map(function (tab) {
      return React.createElement(like.type, {
        key: "betterps5-" + tab, disabled: false, onPress: function () { move(id, tab); g.setTimeout(function () { reshelf(space); }, 0); },
        label: tab === "hidden" ? "Hide from Home" : (here === "hidden" ? "Show in " : "Move to ") + TITLES[tab]
      });
    });

    props.contextItems = kept.filter(function (item) { return !isDelete(item); }).concat(ours, kept.filter(isDelete).map(function (item) {
      return !React || !like || !homebrew(id) ? item : React.createElement(like.type, {
        key: "betterps5-delete", disabled: false, label: item.props.label, onPress: function () { tell("home", {bin: id}); }
      });
    }));
    ok("library menu", id + ", " + items.map(name));
  }

  function options(exports) {
    swap(exports, "fetchExperienceOptionsByTitleId", function (original) {
      return function (id) {
        return Promise.resolve(original.apply(this, arguments)).then(function (items) {
          return Array.isArray(items) ? optionItems(items, String(id)) : items;
        });
      };
    });
    swap(exports, "useKeepInHome", function (original) {
      return function () {
        var out = original.apply(this, arguments);

        if (!out || typeof out !== "object")
          return out;

        out = copy(out);
        out.keepInHomeComponent = null;
        return out;
      };
    });
    swap(exports, "useExperienceOptionsMenu", function (original) {
      return function (args) {
        if (!args || typeof args !== "object")
          return original.apply(this, arguments);

        var own = args.onDeeplink;

        args = copy(args);
        args.onDeeplink = function (url) {
          var to = String(url).indexOf(MOVE) === 0 && String(url).slice(MOVE.length).split(",");

          if (String(url).indexOf(BIN) === 0)
            return bin(String(url).slice(BIN.length));

          return to ? move(to[0], to[1]) : own && own.apply(this, arguments);
        };

        var menu = original.call(this, args);

        if (menu && typeof menu.onOptionsKeyDown === "function")
          menus[args.titleId] = menu.onOptionsKeyDown;

        return menu;
      };
    });
  }

  // The tab of an app: where you moved it, or what the list knows, or a guess.
  function tabOf(item, inMedia) {
    var id = item.titleId, name = String(item.titleName), sony = inMedia ? "media" : "games";
    var named = NAMED.filter(function (app) { return app[0] === id && name.indexOf(app[1]) === 0; })[0];
    var listed = Object.keys(APPS).filter(function (tab) { return APPS[tab].indexOf(id) >= 0; })[0];

    if (TOOLS.test(id) && moved.tools !== "on")
      return "hidden";

    if (moved[id] === "hidden" || Object.prototype.hasOwnProperty.call(SPACE, moved[id]))
      return moved[id];

    if (named || listed)
      return named ? named[2] : listed;

    if (id === GALLERY)
      return "media";

    return !HOMEBREW.test(id) ? sony : EMULATOR.test(name) ? "emulators" : "homebrew";
  }

  // All apps at once, last used first, or only the ones Sony has in Media.
  function apps(db, asked, columns, onlyMedia) {
    var context = db.createAdapter().ctxId, condition = copy(asked.condition);
    var close = function () {
      try { Promise.resolve(db.deleteAdapter(context)).then(null, function () {}); } catch (e) {}
    };

    delete condition.filterTypeDispLocationExperienceSwitcher;
    delete condition.filterTypeDispLocationSpace;
    condition.contentLimit = 1000;
    condition.filterTypeInstall = "installed";  // or an account's games that aren't on this PS5 come too

    if (onlyMedia)
      condition.filterTypeDispLocationSpace = "media";

    return Promise.resolve(db.setSearchCondition(context, condition, asked.sort))
      .then(function () { return db.getItems(context, columns); })
      .then(function (result) { close(); return result.items; }, function (e) { close(); throw e; });
  }

  // The apps of one tab, last used first, and then its library.
  function row(all, media, space, limit) {
    var inMedia = {}, out;

    var ids = all.map(function (item) { return item.titleId; }).sort().join();

    stale = stale || installed !== null && installed !== ids;
    installed = ids;
    media.forEach(function (item) { inMedia[item.titleId] = true; });
    sonyMedia = inMedia;
    all.forEach(function (item) { known[item.titleId] = item; });
    out = all.filter(function (item) { return SPACE[tabOf(item, inMedia[item.titleId])] === space; });

    if (NAMES[space] && known[GAMES])
      out.push(known[GAMES]);

    // Sony never shows more than the limit. The last tile is the library, with the rest in it.
    if (out.length > limit)
      out = out.slice(0, limit - 1).concat(out[out.length - 1]);

    // Sony has one for Games and one for Media, ours open the first one with our tab in the address.
    return out.map(function (item) {
      if (!LIBRARY.test(item.titleId) || space === "game")
        return item;

      item = copy(item);
      item.titleName = (NAMES[space] || "Media").replace(/s$/, "") + " Library";
      item.hubAppUri = "pslibraryhub:main?space=" + space;
      return item;
    });
  }

  function query(db) {
    if (!db || typeof db.getItems !== "function" || typeof db.createAdapter !== "function")
      return;

    swap(db, "setSearchCondition", function (original) {
      return function (context, condition, sort) {
        delete ours[context];

        // Only the rows of the home screen ask with this.
        if (!condition || !condition.filterTypeDispLocationExperienceSwitcher || !condition.filterTypeDispLocationSpace)
          return original.apply(this, arguments);

        ours[context] = {condition: condition, sort: sort};
        user = condition.userId;

        if (!NAMES[condition.filterTypeDispLocationSpace])
          return original.apply(this, arguments);

        var known = copy(condition);

        known.filterTypeDispLocationSpace = "game";  // Sony has no apps in our tabs
        return original.call(this, context, known, sort);
      };
    });
    swap(db, "getItems", function (original) {
      return function (context, columns) {
        var asked = ours[context], result = original.apply(this, arguments);

        if (!asked || !result || typeof result.then !== "function")
          return result;

        var space = asked.condition.filterTypeDispLocationSpace;
        var mine = Promise.all([apps(this, asked, columns), apps(this, asked, columns, true)]).then(function (lists) {
          return row(lists[0], lists[1], space, asked.condition.contentLimit || 14);
        }).then(null, function (e) {
          log("apps failed: " + e);
          return [];
        });

        return Promise.all([result, mine]).then(function (both) {
          var out = copy(both[0]);

          out.items = both[1].length ? both[1] : both[0].items;
          log("row " + space + ": " + out.items.map(function (item) { return item.titleId + " " + item.titleName; }).join(" | "));
          return out;
        });
      };
    });
  }

  // The libraries: each shows the apps of its own tab. A hidden app is in the one of the tab it would go back to.
  function shelves(db) {
    if (!db || typeof db.getItems !== "function" || typeof db.getTotalCount !== "function" || typeof db.createAdapter !== "function")
      return;

    var asked = {}, sony = {}, tabs = {};  // tabs: which library a list belongs to. More than one can be open.

    ["createAdapter", "deleteAdapter", "setSearchCondition", "getItems"].forEach(function (name) {
      var own = db[name];

      sony[name] = function () { return own.apply(db, arguments); };
    });

    function shelfItems(context, columns) {
      var ask = asked[context];

      return Promise.all([apps(sony, ask, columns), apps(sony, ask, ["titleId"], true)]).then(function (lists) {
        lists[1].forEach(function (item) { sonyMedia[item.titleId] = true; });
        lists[0].forEach(function (item) {
          if (item.titleName)
            known[item.titleId] = item;
        });
        return lists[0].filter(function (item) {
          var id = item.titleId, tab = tabOf(known[id] || item, sonyMedia[id]);

          if (TOOLS.test(id) && tab === "hidden")
            return false;

          return SPACE[tab === "hidden" && known[id] ? startTab(id) : tab] === ask.space;
        });
      });
    }

    // Sony's own answer when ours fails. When the PS5 cancelled Sony's question too, because you moved on, nothing went wrong.
    function orSony(what, result) {
      return function (e) {
        return result.then(function (answer) {
          log(what + " failed: " + e);
          return answer;
        });
      };
    }

    swap(db, "createAdapter", function (original) {
      return function () {
        var made = original.apply(this, arguments);

        tabs[made && made.ctxId] = opened;
        return made;
      };
    });
    swap(db, "setSearchCondition", function (original) {
      return function (context, condition, sort) {
        delete asked[context];

        // Sony's library asks for games when it is opened with one of our tabs.
        if (condition && condition.filterTypeDispLocationLibrary && condition.filterTypeDispLocationSpace)
          asked[context] = {condition: condition, sort: sort,
                            space: condition.filterTypeDispLocationSpace === "game" && NAMES[tabs[context]] ? tabs[context] : condition.filterTypeDispLocationSpace};

        return original.apply(this, arguments);
      };
    });
    swap(db, "getItems", function (original) {
      return function (context, columns, from, limit) {
        var result = original.apply(this, arguments);

        if (!asked[context] || !Array.isArray(columns) || columns.indexOf("titleId") < 0)
          return result;

        return Promise.all([result, shelfItems(context, columns)]).then(function (both) {
          var out = copy(both[0]);

          out.items = both[1].slice(from || 0, limit === undefined ? undefined : (from || 0) + limit);
          return out;
        }).then(null, orSony("library", result));
      };
    });
    // The number above the list comes from a second question.
    swap(db, "getTotalCount", function (original) {
      return function (context) {
        var result = original.apply(this, arguments);

        if (!asked[context])
          return result;

        return Promise.all([result, shelfItems(context, ["titleId", "titleName"])]).then(function (both) {
          var out = copy(both[0]);

          out.totalCount = both[1].length;
          return out;
        }).then(null, orSony("library count", result));
      };
    });
  }

  // L1 and R1. Sony's own only know Games next to Media.
  function step(own, by, go) {
    return function (event) {
      var next = spaces && spaces[spaces.indexOf(selected) + by];

      if (!next)
        return NAMES[selected] ? false : own.apply(this, arguments);

      if (event && event.keyEventType === "Down") {
        try { sound.playByID("psfx_change_space"); } catch (e) {}
        log("tab " + selected + " to " + next);
        selected = next;
        go(next);
      }

      return false;
    };
  }

  function keys(exports) {
    swap(exports, "useSpaceFocus", function (original) {
      var last = {};

      return function () {
        var focus = original.apply(this, arguments);

        if (!focus || typeof focus.onRKeyDown !== "function" || typeof focus.onLKeyDown !== "function" ||
            typeof focus.focusSpaceDefaultPosition !== "function")
          return focus;

        // The same functions while Sony's stay the same, or the menu redraws for nothing.
        if (last.right !== focus.onRKeyDown || last.left !== focus.onLKeyDown || last.go !== focus.focusSpaceDefaultPosition)
          last = {right: focus.onRKeyDown, left: focus.onLKeyDown, go: focus.focusSpaceDefaultPosition,
                  r: step(focus.onRKeyDown, 1, focus.focusSpaceDefaultPosition),
                  l: step(focus.onLKeyDown, -1, focus.focusSpaceDefaultPosition)};

        var out = copy(focus);

        shoulder = last;
        out.onRKeyDown = last.r;
        out.onLKeyDown = last.l;
        return out;
      };
    });
  }

  function selection(exports) {
    // Sony starts on the second tile, because the Store or All Apps is the first one. We hide those, so ours is the first you see.
    // Asked at start (the hidden tile is still in the row then) and by Circle, L1 and R1 (it isn't).
    swap(exports, "findSelectedExperienceId", function (original) {
      return function (args) {
        var row = args && args.experiences;
        var visible = function (list) { return Array.isArray(list) ? list.filter(function (tile) { return tile && !HIDDEN.test(tile.titleId); }) : []; };
        var seen = visible(row), before = visible(args && args.prevExperiences);

        // An app that wasn't started from its own tile comes first, and the row goes there. Without this the name stays that of the tile you were on.
        var has = function (list, id) { return list.some(function (tile) { return tile.id === id; }); };

        // In a library a new first one was shown again or just installed, and going there would take you out.
        var stay = seen[0] && !has(before, seen[0].id) && /^pslibraryhub:/.test(within);

        if (seen[0] && before[0] && seen[0].id !== before[0].id && has(seen, before[0].id) && has(before, args.selectedExperienceId) && !stay) {
          ok("last used");
          return seen[0].id;
        }

        if (seen[1] && !(args.prevExperiences && args.prevExperiences.length) && args.fallbackId === seen[1].id) {
          args = copy(args);
          args.fallbackId = seen[0].id;
          return original.call(this, args);
        }

        var known = !Array.isArray(row) || !row[0] || !NAMES[row[0].spaceId] || row.some(function (tile) {
          return tile && tile.id === args.selectedExperienceId;
        });

        return known ? original.apply(this, arguments) : row[0].id;
      };
    });
  }

  function patch(exports) {
    if (!exports || (typeof exports !== "object" && typeof exports !== "function"))
      return;

    if (APP === "settings")
      return sonySettingsLight(exports);

    if ("AppRegistry" in exports) {
      native = exports;

      if (APP === "home" || APP === "page")
        styles(exports);

      if (APP !== "library")
        launches();

      if (APP === "home" || APP === "library")
        hear(APP, act);

      if (APP === "home")
        circle();
    }

    if (typeof exports.createElement === "function" && typeof exports.useContext === "function")
      React = React || exports;

    elements(exports);
    linking = linking || exports.LinkingPS;

    if (APP === "library")
      shelves(exports.AppBrowseItemAccessor);

    if (APP !== "home")
      return;

    if (exports.SceneControl)
      background(exports.SceneControl);

    rowSize(exports);
    tabs(exports);
    query(exports.AppBrowseItemAccessor);
    keys(exports);
    selection(exports);
    options(exports);

    if (exports.default && typeof exports.default === "object") {
      rowSize(exports.default);
      tabs(exports.default);
    }
  }

  // capture.js calls this with the menu's module loader, before the first module has run.
  g.__betterps5Look = function (require) {
    var modules = require.m, count = 0;

    Object.keys(modules).forEach(function (id) {
      var factory = modules[id];

      if (typeof factory !== "function")
        return;

      count++;
      modules[id] = function (module, exports, req) {
        var result = factory.call(this, module, exports, req);

        try { patch(module.exports); } catch (e) { log("module " + id + ": " + e); }
        return result;
      };
    });
    log((APP === "home" ? "home screen" : APP) + ", " + count + " modules");
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
