// Runs capture.js + look.js against a stand-in for Sony's menu start-up. Usage: node look_test.js
// Module shapes and numbers are the ones of ZhiThemes' theme_harness.js (firmware 9.60).
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const capture = read('../third_party/nexHEN/source/shellui/folders/scripts/capture.js'), look = read('look.js');

function start(app, modules, moved) {
  const logs = [], box = {console: {log: t => logs.push(t)}, __betterps5App: app, __betterps5Tabs: moved, HermesInternal: {}, modules, Function, fetch, setTimeout: (f, ms) => { timers.push([f, ms]); }, clearTimeout() {}};  // Function: the modules below live out here
  vm.createContext(box); vm.runInContext(look, box); vm.runInContext(capture, box);
  box.req = vm.runInContext(`(function () {
    const cache = {}; function req(id) { if (cache[id]) return cache[id].exports;
      const module = cache[id] = {i: id, l: false, exports: {}}; req.m[id].call(module.exports, module, module.exports, req); module.l = true; return module.exports; }
    req.m = modules; req.c = cache; req(0); return req; })()`, box);
  assert(!logs.some(l => /failed|could not|module \d+:/.test(l)), logs.join('\n'));
  return {req: box.req, logs};
}
const slide = {interpolate: o => 'slide' + o.outputRange};
const told = [], sent = [], ears = [], links0 = [], router = {Register: (...a) => sent.push(a.join()), Send: (app, name, what) => sent.push(app + ' ' + JSON.stringify(what))};
const rn = module => { module.exports = {AppRegistry: {}, AppState: {addEventListener() {}}, NativeModules: {VshNMApplicationMessageRouterModule: router, VshNMApplicationLinkingPSModule: {OpenURL: async x => { sent.push('start ' + x); }}}, DeviceEventEmitter: {addListener: (name, f) => (/^url/.test(name) ? links0 : ears).push(f), emit: (name, event) => told.push(event.data.TableName + ' ' + event.data.titleId)}, Animated: {View: 'AView', Value: class { constructor(v) { this.v = v; } setValue(v) { this.v = v; } interpolate(o) { return o; } }, loop: () => ({start() {}, stop() {}}), sequence: x => x, timing: (a, o) => ({start() { a.v = o.toValue; }})}, StyleSheet: {create: s => s}, SystemSoundPS: {playByID() {}}, IconPS: {getImageProps: x => ({source: x.iconId})}, ...Object.fromEntries(['View', 'Text', 'Image', 'Modal', 'ScrollView', 'FocusLayerPS', 'ContentListItemPS', 'Button'].map(x => [x, x])), MenuListItemPS: {Button: 'Item', Switch: 'Switch'}, LinkingPS: {openURL: x => sent.push('open ' + x)}}; };
// The installer on the PS5 (ShadowMountPlus 1.17beta13b). answers: path -> data, a function of the question, or {http: 404}
const answers = {}, asked = [];
const fetch = async (url, o) => { const path = url.replace('http://127.0.0.1:10101/api/v1/', '').replace('http://127.0.0.1:10150/', o.method + ' '), body = JSON.parse(o.body || '{}'); asked.push(path + (o.body ? ' ' + o.body : '')); let a = answers[path]; if (typeof a === 'function') a = a(body); if (!a) throw 'no installer'; if (Array.isArray(a)) return {ok: true, status: 200, json: async () => structuredClone(a)}; const {http = 200, ...data} = a; return {ok: http < 300, status: http, json: async () => data}; };
const settle = () => new Promise(done => setImmediate(() => setImmediate(() => setImmediate(done)))), timers = [];
const row = ids => ids.map(e => { const [, titleId, titleName] = /^(\S+) ?(.*)$/.exec(e); return {titleId, titleName, id: titleId}; });

(async () => {
  let row1, homeBox; const painted = [], played = [], went = [], calls = [], dead = [], relinks = [], moves = {}, conditions = {}; let adapters = 0, own = 0, broken = false;
  // Sample apps, last used first; the second list is what Sony has in Media.
  let installed = row(['NPXS40047 PlayStation Store', 'NPXS40056 All Apps', 'PPSA99361 GoldenNote', 'PLDM00001 Payload Manager', 'NPXS40075 Media Gallery', 'PPSA99016 ProsperoEden', 'PPSA99000 ProsperoStore', 'PPSA74126 Stremio Plus',
    'PPSA01111 Some Game', 'PPSA11453 BlackBox', 'PPSA05688 Spotify', 'FAKE78001 Just Shapes & Beats (Steam)', 'FAKE77031 Playden', 'PPSA99058 Some Homebrew', 'CUSA01111 A PS4 Game', 'PLJM16000 A Japanese disc', 'NPXS40139 App Library', 'NPXS40071 Game Library']);
  const sonyMedia = ['NPXS40056', 'PLDM00001', 'PPSA74126', 'PPSA05688', 'NPXS40139'];
  const focus = {onRKeyDown() { own++; }, onLKeyDown() { own++; }, focusSpaceDefaultPosition: s => went.push(s)};
  const home = start('home', {
    0: (m, e, r) => { r(3); r(24); r(261); r(262); r(5); r(6); r(7); r(8); r(10); r(11); },
    1: rn,
    3: (m, e) => { e.Fragment = 'F'; e.jsx = e.jsxs = (type, props) => ({type, props}); },
    24: (m, e, r) => { Object.assign(e, {EXPERIENCE_SIZE: 106, SCALED_EXP_SIZE: 168, EXPERIENCE_SCALE: 1.58, MINIMIZED_EXP_MARGIN_TOP: 48, MINIMIZED_EXP_SIZE: 80, MINIMIZED_EXP_SCALE: .476, VERTICAL_HEIGHT_CHANGE: 40, BORDER_RADIUS: 16});
      e.default = r(1).StyleSheet.create({container: {height: 168}, experienceTitle: {}, focusContainer: {borderRadius: 25}, optionsMenuStyle: {height: 106, width: 106}, strandContainer: {height: 168}}); },
    262: (m, e, r) => { const at = () => ({transform: [{scale: slide}, {translateX: slide}]}); row1 = r(1).StyleSheet.create({position0: {}, selected0: at(), selected1: at()}); e.SceneControl = {setBackground: x => { painted.push(x); }, setSystemBgm: x => { played.push(x && x.src); }}; },
    261: (m, e, r) => { homeBox = r(1).StyleSheet.create({homeContainer: {transform: [{translateY: slide}]}}).homeContainer; e.default = r(1).StyleSheet.create({spaceSwitcherWrapper: {}, systemWrapper: {}, experienceSwitcherWrapper: {height: r(24).SCALED_EXP_SIZE}}); },
    5: (m, e) => { e.spaceIds = ['game', 'media']; e.textBySpaceId = {game: 'Games', media: 'Media'}; },
    6: (m, e) => { e.AppBrowseItemAccessor = {createAdapter: () => ({ctxId: 'c' + ++adapters}), deleteAdapter: async c => { dead.push(c); },
      setSearchCondition: async (c, w) => { conditions[c] = w; calls.push(w); }, getItems: async c => { const w = conditions[c], s = w.filterTypeDispLocationSpace; if (broken && !s) throw 'broken'; return {total: 9, items: installed.filter(x => !s || (s === 'media') === sonyMedia.includes(x.titleId)).slice(0, w.contentLimit)}; }}; },
    7: (m, e) => { e.useSpaceFocus = () => focus; },
    8: (m, e) => { e.findSelectedExperienceId = a => a.experiences.some(t => t.id === a.selectedExperienceId) ? a.selectedExperienceId : a.fallbackId; },
    11: (m, e) => { Object.assign(e, {fetchExperienceOptionsByTitleId: async id => ['CLOSE', 'CHECK_PATCH', 'DELETE'].map(x => ({id: 'MENU_ID_APPLICATION_' + x})).concat(['CHECK_PATCH', 'SAVE_DATA_MANAGEMENT_PS5_AUTO', 'GAME_DATA_MANAGEMENT', 'INTELLECTUAL_PROPERTY_NOTICES'].map(x => ({id: 'MENU_ID_' + x}))),
      useKeepInHome: () => ({keepInHomeComponent: 'switch', onOptionsMenuClose: 1}), useExperienceOptionsMenu: a => a}); },
    10: (m, e) => { Object.assign(e, {Fragment: 'F', createElement: (type, props, ...kids) => ({type, key: props && props.key, props: {...props, kids}}), cloneElement: (x, more) => ({...x, props: {...x.props, ...more}}), useRef: (v = null) => ({current: v}), useContext() {}, useState: v => [v, x => relinks.push(x)], useEffect: f => f()}); },
  }, moves);
  const r = home.req, c = r(24), db = r(6).AppBrowseItemAccessor;
  assert.deepStrictEqual([c.EXPERIENCE_SIZE, c.SCALED_EXP_SIZE, r(261).default.experienceSwitcherWrapper.height, r(261).default.experienceSwitcherWrapper.marginTop], [196, 248, 248, 592]);
  assert.deepStrictEqual([c.MINIMIZED_EXP_MARGIN_TOP + 592, c.VERTICAL_HEIGHT_CHANGE], [48, 40]);  // the small tile of the game page stays in Sony's corner
  assert.strictEqual(r(3).jsx('Hub', {HubCache: {}, hubStyles: {}, marginTop: 208}).props.marginTop, 128);
  const page = (hubUrl, isHubFocused) => { const s = r(3).jsx('Page', {hubUrl, isHubFocused, focusLayerName: 'hub', style: {height: 1080}}).props.style; return s[1] ? s[1].top : 0; };
  assert.deepStrictEqual([page('pshome:gamehub?titleId=A', false), page('pslibraryhub:main', false), page('pslibraryhub:main', true)], [294 - 966, 0, 294 - 966]);
  const media = r(3).jsx('Page', {hubUrl: 'psmediahub:main?titleId=A', isHubFocused: false, focusLayerName: 'hub', style: {height: 1080}}, 'k');  // title and Start above the tiles
  assert.deepStrictEqual([media.type, media.props.style.transform[0].translateY, media.props.children.type], ['View', -283, 'Page']);
  assert.strictEqual(r(3).jsx('Page', {hubUrl: 'psmediagalleryhub:main', focusLayerName: 'hub', style: {}}).type, 'View');
  const name = id => r(3).jsx('Name', {animatedStyles: {}, index: 0, experience: {id}});
  assert.deepStrictEqual([name('PPSA01111').props.style.opacity, name('NPXS40071').type], [0, 'Name']);  // the libraries keep their small name
  // Up and Down: top bar, Play, tiles
  const jsx1 = r(3).jsx, slides = [], keys = [], links = p => jsx1('Layer', p).props;
  const spot = id => jsx1('Tile', {testID: 'focused-item-' + id, onUpKeyDown: () => { keys.push('up'); return true; }, onDownKeyDown: () => { keys.push('down'); return true; }});
  const under = upCandidate => { const c = jsx1('Layer', {testID: 'experience-switcher-focus-layer', focusCustomSettings: {upCandidate}, onHighlight: () => slides.push(1)}), out = c.type(c.props);
    assert.strictEqual(jsx1('Layer', {...out.props}).type, 'Layer'); return out.props; };  // drawn in two passes, like Sony's: changed once
  const tiles = () => links({testID: 'tile-item-focus-layer', focusCustomSettings: {upCandidate: 'space-switcher-game'}, children: [spot('PPSA01111'), null]}).onHighlight();
  assert.deepStrictEqual(['PPSA01111', 'NPXS40071', 'NPXS40139'].map(id => links({testID: 'tile-item-focus-layer', focusCustomSettings: {upCandidate: 'space-switcher-game'}, children: [spot(id), null]}).focusCustomSettings.upCandidate), ['betterps5-page', 'space-switcher-game', 'space-switcher-game']);
  assert.deepStrictEqual(['PPSA01111', 'NPXS40071', ''].map(downCandidate => links({name: 'home-system', focusCustomSettings: {downCandidate}}).focusCustomSettings.downCandidate), ['betterps5-page', 'NPXS40071', '']);
  const back = {upCandidate: 'PPSA01111'}, on = {upCandidate: 'space-switcher-game', downCandidate: 'PPSA01111'};
  assert.deepStrictEqual({...under('PPSA01111').focusCustomSettings}, back); assert.strictEqual(under('PPSA01111').name, 'betterps5-page');
  spot('PPSA01111').props.onUpKeyDown(); assert.deepStrictEqual({...under('PPSA01111').focusCustomSettings}, on); under('PPSA01111').onHighlight(); assert.strictEqual(slides.length, 0);  // Up to Play: nothing slides
  tiles(); assert.deepStrictEqual({...under('PPSA01111').focusCustomSettings}, back); assert.deepStrictEqual(relinks, [true, false]);  // on the tiles again: ready for Down to the cards and Up back
  keys.length = 0; assert.strictEqual(spot('PPSA01111').props.onDownKeyDown(), false); assert.strictEqual(keys.join(), '');  // nothing below an app
  spot('NPXS40071').props.onDownKeyDown(); under('NPXS40071').onHighlight(); assert.deepStrictEqual([slides.length, keys.join()], [1, 'down']); assert.deepStrictEqual({...under('PPSA01111').focusCustomSettings}, back);
  links({name: 'home-system', focusCustomSettings: {downCandidate: 'PPSA01111'}}).onHighlight(); assert.deepStrictEqual({...under('PPSA01111').focusCustomSettings}, on); tiles();  // Triangle: on the top bar without Up
  // The Options menu ends where the tile ends, other menus keep their own place
  const menuAt = props => ({...jsx1('OptionsMenuPS', {contextItems: [], ...props}).props.menuStyle}); assert.deepStrictEqual([menuAt({globalItems: []}), menuAt({globalItems: [], menuStyle: {collision: 'flipfit'}}), menuAt({})], [{menuPosition: 'right', verticalAlign: 'bottom', collision: 'fit'}, {collision: 'flipfit'}, {}]);
  assert.deepStrictEqual([row1.selected0.transform[1].translateX.replace(/(\.\d)\d+/g, '$1'), row1.selected1.transform.length], ['slide-77.4,4,42.5', 2]);
  assert.strictEqual(r(5).spaceIds.join(), 'game,betterps5_homebrew,media,betterps5_emulators'); assert.deepStrictEqual([r(5).textBySpaceId.betterps5_homebrew, r(5).textBySpaceId.betterps5_emulators, r(5).textBySpaceId.game], ['Homebrew', 'Emulators', 'Games']);

  // The four rows: each app in one tab, last used first
  const items = async (space, contentLimit = 14) => { const id = db.createAdapter().ctxId; await db.setSearchCondition(id, {userId: 1, contentLimit, filterTypeDispLocationSpace: space, filterTypeDispLocationExperienceSwitcher: 'display'}, []); return (await db.getItems(id, ['titleId'])).items; };
  const ask = async (space, limit) => (await items(space, limit)).map(x => x.titleId).join(), all = async () => Promise.all(r(5).spaceIds.map(s => ask(s)));
  const rows = ['NPXS40047,PPSA01111,FAKE78001,CUSA01111,PLJM16000,NPXS40071', 'PPSA99361,PPSA99000,PPSA11453,PPSA99058,NPXS40071', 'NPXS40056,NPXS40075,PPSA74126,PPSA05688,NPXS40139', 'PPSA99016,FAKE77031,NPXS40071'];
  assert.deepStrictEqual(await all(), rows); assert.strictEqual(rows.join().split(',').length, installed.length + 1);  // everything once, the library of our two tabs on top, without the tool
  moves.tools = 'on'; assert.strictEqual(await ask('betterps5_homebrew'), 'PPSA99361,PLDM00001,PPSA99000,PPSA11453,PPSA99058,NPXS40071'); delete moves.tools;  // Payload Manager only with Show system tools
  assert.strictEqual(dead.length, 10); assert(calls.every(w => w.contentLimit === 1000 || w.filterTypeDispLocationExperienceSwitcher === 'display'));  // our own adapters are closed again
  assert.strictEqual(await ask('game', 4), 'NPXS40047,PPSA01111,FAKE78001,NPXS40071'); assert.strictEqual(await ask('betterps5_homebrew', 3), 'PPSA99361,PPSA99000,NPXS40071');  // Sony's length, the library stays last
  moves.PPSA99361 = 'games'; moves.PPSA05688 = 'nonsense'; moves.PPSA01111 = 'toString'; assert.deepStrictEqual((await all()).slice(0, 2), ['NPXS40047,PPSA99361,PPSA01111,FAKE78001,CUSA01111,PLJM16000,NPXS40071', 'PPSA99000,PPSA11453,PPSA99058,NPXS40071']); delete moves.PPSA99361;  // your own moves win, a broken one does nothing
  const last = async space => { const x = (await items(space)).at(-1); return [x.titleName, x.hubAppUri]; };
  assert.deepStrictEqual([await last('game'), await last('betterps5_homebrew'), await last('media'), await last('betterps5_emulators')], [['Game Library', undefined], ['Homebrew Library', 'pslibraryhub:main?space=betterps5_homebrew'], ['Media Library', 'pslibraryhub:main?space=media'], ['Emulator Library', 'pslibraryhub:main?space=betterps5_emulators']]);
  assert(calls.filter(w => !w.filterTypeDispLocationExperienceSwitcher).every(w => w.filterTypeInstall === 'installed'));  // no games that are only on the account
  const one = async (titleName, id) => { const was = installed; installed = row([id + ' ' + titleName, 'NPXS40071 Game Library']); const at = await all(); installed = was; return r(5).spaceIds[at.findIndex(x => x.includes(id))]; };
  assert.deepStrictEqual([await one('A real game', 'PPSA11453'), await one('My N64 Emulator', 'PPSA98000'), await one('Ghost VR', 'PPSA99480'), await one('RadioPS5', 'PPSA99480')], ['game', 'betterps5_emulators', 'betterps5_emulators', 'media']);  // same ID, other app
  installed = row(['PPSA99000 ProsperoStore', 'NPXS40071 Game Library']); assert.strictEqual(await ask('betterps5_emulators'), 'NPXS40071');  // never an empty row: the library is always there
  broken = true; assert.strictEqual(await ask('game'), 'PPSA99000,NPXS40071'); broken = false;  // Sony's own row when ours fails
  const other = db.createAdapter().ctxId; await db.setSearchCondition(other, {userId: 1}, []); assert.strictEqual((await db.getItems(other)).items.length, 2); assert.deepStrictEqual(calls.pop(), {userId: 1});  // other questions stay Sony's

  const tab = (name, on) => r(3).jsx('View', {name: 'space-switcher-' + name, focusable: true, children: {props: {style: [{}, on ? false : {opacity: .6}]}}});
  const down = {keyEventType: 'Down'}, use = () => r(7).useSpaceFocus();
  assert.strictEqual(use().onRKeyDown, use().onRKeyDown);
  tab('game', true); tab('media', false); use().onLKeyDown(down); assert.deepStrictEqual([own, went.join()], [1, '']);  // left of Games: Sony's
  use().onRKeyDown({keyEventType: 'Repeat'}); for (let k = 0; k < 4; k++) use().onRKeyDown(down);
  assert.deepStrictEqual([own, went.join()], [1, 'betterps5_homebrew,media,betterps5_emulators']);  // and nothing right of Emulators
  for (let k = 0; k < 3; k++) use().onLKeyDown(down); assert.deepStrictEqual([own, went.slice(3).join()], [1, 'media,betterps5_homebrew,game']);

  // The Options menu
  tab('game', true); const menuOf = async id => (await r(11).fetchExperienceOptionsByTitleId(id)).map(x => x.id.replace('MENU_ID_', '')), menu = await r(11).fetchExperienceOptionsByTitleId('PPSA01111');
  assert.deepStrictEqual(await menuOf('PPSA01111'), ['APPLICATION_CLOSE', 'APPLICATION_CHECK_PATCH', 'GAME_DATA_MANAGEMENT', 'betterps5-move', 'betterps5-hide', 'APPLICATION_DELETE']);
  assert.deepStrictEqual(await menuOf('NPXS40071'), ['APPLICATION_CLOSE', 'APPLICATION_CHECK_PATCH', 'GAME_DATA_MANAGEMENT', 'APPLICATION_DELETE']);  // Sony's own tiles can't be moved
  const [to, hide] = menu.filter(x => /^betterps5/.test(x.id)); assert.strictEqual(to.subItems.map(x => x.label).join(), 'Homebrew,Media,Emulators');
  assert.deepStrictEqual({...r(11).useKeepInHome()}, {keepInHomeComponent: null, onOptionsMenuClose: 1});
  const links2 = [], press = url => r(11).useExperienceOptionsMenu({onDeeplink: u => links2.push(u)}).onDeeplink(url), all4 = installed; installed = row(['PPSA01111 Some Game', 'PPSA05688 Spotify', 'NPXS40071 Game Library']);
  press('psgm:play'); assert.strictEqual(links2.join(), 'psgm:play'); press(to.subItems[2].actionUrl); assert.strictEqual(await ask('betterps5_emulators'), 'PPSA01111,NPXS40071'); assert(home.logs.includes('[nexHEN] BetterPS5 move PPSA01111 emulators')); assert.deepStrictEqual(told, ['tbl_iconinfo_0000000001 PPSA01111']);
  press(hide.actionUrl); assert(!(await all()).join().includes('PPSA01111')); installed = all4; delete moves.PPSA01111;
  // Asked by the game page and the library: L1/R1, Options and a move
  assert(sent.includes('betterps5-home,do')); assert(sent.includes('betterps5-library {"move":["PPSA01111","hidden"]}'));
  const say = data => ears[0]({target: 'betterps5-home', name: 'do', data}), opened = []; went.length = 0;
  const [stood] = ['PPSA01111', 'PPSA05688'].map(x => jsx1('Layer', {testID: 'tile-item-focus-layer', focusCustomSettings: {}, children: [spot(x)]})); stood.props.onHighlight();
  for (const titleId of ['PPSA01111', 'PPSA05688']) r(11).useExperienceOptionsMenu({titleId, onOptionsKeyDown: e => opened.push(titleId + e.keyEventType)});
  say({options: true}); ears[0]({target: 'channel-pshome:gamehub', data: {options: true}}); assert.deepStrictEqual(opened, ['PPSA01111Down']);
  tab('game', true); r(7).useSpaceFocus(); say({step: 'r'}); assert.deepStrictEqual(went, ['betterps5_homebrew']);
  told.length = 0; say({move: ['PPSA99361', 'media']}); assert.deepStrictEqual(told, ['tbl_iconinfo_0000000001 PPSA99361']); assert(!home.logs.some(l => /move PPSA99361/.test(l))); delete moves.PPSA99361;
  const start14 = (prevExperiences, fallbackId = 'c') => r(8).findSelectedExperienceId({experiences: [{id: 's', titleId: 'NPXS40047', spaceId: 'game'}, ...['b', 'c', 'd'].map(id => ({id, titleId: 'PPSA00001', spaceId: 'game'}))], prevExperiences, fallbackId});
  assert.deepStrictEqual([start14([]), start14(undefined), start14([{id: 'c'}]), start14([], 'd')], ['b', 'b', 'c', 'd']);  // what 14.42 asks at start still has the hidden Store in it
  const after = (now, was, selectedExperienceId) => { const tiles = x => x.split('').map(id => ({id, titleId: id === 's' ? 'NPXS40047' : 'PPSA00001', spaceId: 'game'})); return r(8).findSelectedExperienceId({experiences: tiles(now), prevExperiences: tiles(was), selectedExperienceId, fallbackId: 'z'}); };
  assert.deepStrictEqual([after('scabd', 'sabcd', 'b'), after('sbacd', 'sabcd', 'b'), after('sabcd', 'sabcd', 'b'), after('sbcd', 'sabcd', 'c')], ['c', 'b', 'b', 'c']);  // c was started with our Store button: the name follows. Hiding the first app doesn't move you.
  // In a library an app you show again, or one that just finished installing, comes first too. That must not take you out of it. One you start there was in the row before.
  { const hub = (on, hubUrl = 'pslibraryhub:main?space=game') => jsx1('Page', {hubUrl, isHubFocused: on, focusLayerName: 'hub', style: {}});
    hub(true); assert.deepStrictEqual([after('sxabc', 'sabc', 'c'), after('sbac', 'sabc', 'c')], ['c', 'b']); hub(false); assert.strictEqual(after('sxabc', 'sabc', 'c'), 'x'); hub(true); hub(true, 'pshome:gamehub?titleId=A'); assert.strictEqual(after('sxabc', 'sabc', 'c'), 'x'); }
  const pick = (spaceId, selectedExperienceId) => r(8).findSelectedExperienceId({experiences: [{id: 'a', spaceId}, {id: 'b', spaceId}], selectedExperienceId, fallbackId: 'b'});
  assert.deepStrictEqual([pick('betterps5_homebrew', 'NPXS40063'), pick('betterps5_homebrew', 'b'), pick('game', 'NPXS40063'), pick('media', 'b')], ['a', 'b', 'a', 'b']);  // NPXS40063 is what Circle, L1 and R1 ask for

  // The top bar and our pages. The stand-in keeps one state per page component and draws again after each press.
  const bar = p => jsx1('Button', p), noop = () => sent.push('sony'), storeB = bar({iconId: '/i.png', title: 'BetterPS5', onPress: noop}).props, usbB = bar({iconId: 'search', testID: 'system-search', title: 'Search', onPress: noop}).props;
  assert.deepStrictEqual([storeB.title, usbB.title], ['Store', 'Install from USB']);
  const pages = bar({iconId: 'settings', testID: 'system-settings', onPress: noop}), gear = pages.props.children.props, lead = {name: 'space-switcher', focusCustomSettings: {}, children: ['a', 'b']};
  jsx1('Layer', lead); jsx1('RCTLayer', lead); assert.strictEqual(lead.children.length, 2);  // only the tabs
  installed = row(['PPSA99000 ProsperoStore', 'PPSA01111 Some Game', 'PPSA99016 ProsperoEden', 'PLDM00001 Payload Manager', 'NPXS40071 Game Library']); await all();
  const R = r(10), states = [null, {}]; let at = 0; const was = R.useState;
  const draw = () => { at = 0; R.useState = () => { const i = at++; return [states[i], v => { states[i] = v; }]; }; const out = pages.type(pages.props); R.useState = was; return out.props.kids[1].props; };
  const lineOf = name => { const find = x => !x ? null : x.type && ['Sides', 'Prune'].includes(x.type.name) ? find(x.type(x.props)) : Array.isArray(x) ? x.map(find).find(Boolean) : x.props && ((x.props.row && x.props.row.name === name) || x.props.title === name ? x : find(x.props.kids)); return find(draw().kids); };
  const right = name => lineOf(name).props.row; draw(); sent.length = 0;
  storeB.onPress(); assert.strictEqual(states[0], 'store'); assert.deepStrictEqual(sent, []); await settle(); usbB.onPress(); assert.strictEqual(states[0], 'usb'); lineOf('OK').props.onPress(); assert(!draw().visible); await settle();
  // Behind our pages is the PS5's own background. What Sony wants meanwhile comes back when they close, and the store has its own.
  const scene = r(262).SceneControl, pic = uri => ({uri, basemat: 'EllipseNarrow', fallbackUri: '/system_ex/vsh_asset/bg_hub_default.dds.zst'}), LIGHT = '/user/data/BetterPS5/assets/light-cyan.png';
  painted.length = 0; scene.setBackground(pic('silksong')); storeB.onPress(); draw(); scene.setBackground(pic('minecraft')); gear.onPress(); draw(); scene.setBackground(pic('rounds')); draw(); states[0] = null; draw(); draw();
  assert.deepStrictEqual(painted.map(x => x.uri), ['silksong', LIGHT, 'rounds']); assert.strictEqual(JSON.stringify(painted[0]), JSON.stringify({uri: 'silksong', basemat: 'EllipseNarrow', fallbackUri: LIGHT}));  // a picture that can't be loaded gives ours
  // The same with a game's music: none behind our pages, and the one of the tile you are on when they close. Behind a small window it goes on.
  { const song = src => ({src, type: 'AppSnd0'}); scene.setSystemBgm(song('a')); storeB.onPress(); draw(); draw(); scene.setSystemBgm(song('b')); assert.deepStrictEqual(played, ['a', null]); states[0] = null; draw(); draw(); scene.setSystemBgm(null); assert.deepStrictEqual(played, ['a', null, 'b', null]); states[0] = 'missing'; draw(); draw(); states[0] = null; draw(); draw(); }
  painted.length = 0; for (const x of ['hub_default', 'NPXS40071', 'NPXS40139', 'NPXS40075']) scene.setBackground({uri: '/system_ex/vsh_asset/bg_' + x + '.dds.zst', type: 'SlideInLeft'});  // every standard one, not the Media Gallery's own
  assert.deepStrictEqual(painted.map(x => x.uri === LIGHT && x.type === 'Fade'), [true, true, true, false]);
  { const under = jsx1('AView', {style: homeBox, children: 'home'}), kids = under.type({children: 'home'}).props.kids; const inner = {style: homeBox}; jsx1('AView', inner); assert.strictEqual(jsx1('View', {style: inner.style}).type, 'View', 'once'); assert.strictEqual(kids[0].type.name, 'Light'); assert.strictEqual(jsx1('AView', {style: {}}).type, 'AView'); assert.match(JSON.stringify(kids[0].type({})), /beam\.png/); }
  // Settings: categories, groups on the left, their lines on the right. open() goes to a group like a person would.
  const openSide = (page, side) => { states[0] = null; gear.onPress(); assert.strictEqual(states[0], 'settings'); lineOf(page).props.onPress(); const group = groupOf(side); group.onFocus(); return draw; };
  const sidesOf = () => { const find = x => !x ? null : Array.isArray(x) ? x.map(find).find(Boolean) : x.type && x.type.name === 'Sides' ? x : x.props && find(x.props.kids); return find(draw().kids); };
  const groupOf = name => { const s = sidesOf(), out = s.type(s.props), find = x => !x ? null : Array.isArray(x) ? x.map(find).find(Boolean) : x.props && (x.props.accessibilityLabel === name && x.props.onFocus ? x.props : find(x.props.kids)); return find(out); };
  const sayNow = () => JSON.stringify(draw().kids, (k, v) => v && v.type && ['Sides', 'Prune'].includes(v.type.name) ? v.type(v.props) : v), goBack = () => draw().kids[0].props.onBackKeyDown({keyEventType: 'Down'});
  const calm = async () => { for (let k = 0; k < 4; k++) await settle(); };
  openSide('Home Screen', 'System Tools'); assert.strictEqual(right('Show system tools').on, false); lineOf('Show system tools').props.onPress(); assert.deepStrictEqual([moves.tools, right('Show system tools').on], ['on', true]); assert(home.logs.includes('[nexHEN] BetterPS5 move tools on')); lineOf('Show system tools').props.onPress(); assert.strictEqual(moves.tools, 'off');
  openSide('Store and Installing', 'Install from USB'); assert.strictEqual(right('Show file names').on, false); lineOf('Show file names').props.onPress(); assert.strictEqual(right('Show file names').on, true); assert(home.logs.includes('[nexHEN] BetterPS5 move filenames on')); delete moves.filenames;
  lineOf('Delete the file after installing').props.onPress(); assert.strictEqual(moves.tidy, 'on'); delete moves.tidy;
  openSide('Backup and Repair', 'Help and Repair'); assert(lineOf('Save logs to USB')); assert(lineOf('Restart the home menu') && lineOf('Restart the store'));
  for (const id of Object.keys(moves)) delete moves[id];
  Object.assign(moves, {PPSA01111: 'media', PPSA99016: 'hidden', PLDM00001: 'homebrew', PPSA00009: 'hidden'}); openSide('Home Screen', 'Moved Apps');  // one that isn't installed any more isn't in the lists
  assert.strictEqual(right('Some Game').right, 'Back to Games'); assert(!lineOf('Undo all moves')); moves.PPSA99000 = 'media'; lineOf('Undo all moves').props.onPress(); assert.strictEqual(moves.PPSA01111, 'media'); lineOf('Press again to undo 2 moves').props.onPress(); assert(!('PPSA01111' in moves) && !('PPSA99000' in moves)); assert.strictEqual(moves.PPSA99016, 'hidden'); assert.match(sayNow(), /No app was moved/);
  openSide('Home Screen', 'Hidden Apps'); assert.strictEqual(right('ProsperoEden').right, 'Show in Emulators'); lineOf('ProsperoEden').props.onPress(); assert(!('PPSA99016' in moves)); assert.match(sayNow(), /No app is hidden/);
  // The colour of our background: at once behind everything, also when it comes from the library's side. A name nobody knows gives the normal one.
  { openSide('Home Screen', 'Background'); assert.strictEqual(right('Cyan').right, 'Chosen'); painted.length = 0; lineOf('Pink').props.onPress(); assert.deepStrictEqual([moves.background, right('Cyan').right, right('Pink').right, painted.pop().uri], ['pink', '', 'Chosen', LIGHT.replace('cyan', 'pink')]);
    assert(home.logs.includes('[nexHEN] BetterPS5 move background pink')); const ray = () => JSON.stringify(jsx1('AView', {style: homeBox, children: 'home'}).type({children: 'home'}).props.kids[0].type({})); assert.match(ray(), /beam\.png.*"tintColor":"#ff80ba"/);
    states[0] = null; draw(); scene.setBackground(pic('silksong')); assert.strictEqual(painted.pop().fallbackUri, LIGHT.replace('cyan', 'pink')); openSide('Home Screen', 'Background'); lineOf('Cyan').props.onPress(); assert(!('background' in moves)); assert(home.logs.includes('[nexHEN] BetterPS5 move background auto')); assert.strictEqual(painted.pop().uri, LIGHT);
    moves.background = 'teal'; assert.strictEqual(right('Cyan').right, 'Chosen'); delete moves.background;
    const fs = require('fs'), names = [...fs.readFileSync(__dirname + '/look.js', 'utf8').matchAll(/^    \["(\w+)", "\w+", "#\w{6}"\]/gm)].map(x => x[1]), tabs = fs.readFileSync(__dirname + '/tabs.h', 'utf8'), starter = fs.readFileSync(__dirname + '/../starter/main.cpp', 'utf8');
    assert.strictEqual(names.length, 8); names.forEach((x, i) => { assert(fs.existsSync(__dirname + '/light-' + x + '.png'), x); assert(!i || tabs.includes('"' + x + '"'), x); assert(starter.includes('LIGHT(' + x + ')'), x); }); }
  goBack(); assert.strictEqual(states[0], 'settings'); lineOf('PS5 Settings').props.onPress(); assert.deepStrictEqual([states[0], sent.pop()], [null, 'sony']);
  // The store you choose opens with the Store button, as long as it is on the PS5. One that isn't on our list never does.
  openSide('Store and Installing', 'Store'); assert.deepStrictEqual([right('BetterPS5').right, right('ProsperoStore').right, !!lineOf('RecompStore')], ['Chosen', '', false]);
  lineOf('ProsperoStore').props.onPress(); assert.deepStrictEqual([moves.shop, right('BetterPS5').right, right('ProsperoStore').right], ['PPSA99000', '', 'Chosen']); assert(home.logs.includes('[nexHEN] BetterPS5 move shop PPSA99000'));
  lineOf('ProsperoStore').props.onHighlight(); goBack(); assert.strictEqual(states[0], 'installing'); goBack(); assert.strictEqual(states[0], 'settings');  // from the right first to the left
  states[0] = null; sent.length = 0; storeB.onPress(); assert.deepStrictEqual([states[0], sent.pop()], [null, 'open psgm:play?id=PPSA99000']);
  for (const id of ['PPSA92000', 'PPSA01111', 'nonsense']) { moves.shop = id; storeB.onPress(); assert.deepStrictEqual([states[0], sent.length], ['store', 0]); states[0] = null; await settle(); }
  moves.shop = 'PPSA99000'; openSide('Store and Installing', 'Store'); lineOf('BetterPS5').props.onPress(); assert(!('shop' in moves)); assert(home.logs.includes('[nexHEN] BetterPS5 move shop auto')); storeB.onPress(); assert.strictEqual(states[0], 'store'); states[0] = null; await settle();
  // Our helper's own switches: only there when it runs, and back off when the fan can't be changed.
  openSide('Games and Performance', 'Cooling'); await calm(); assert(!lineOf('Cooler PS5')); assert.match(sayNow(), /helper isn't running/); const still = {cool: false, fps: false, low: false, heat: false, memory: false, speed: false}; answers['GET settings'] = still;
  openSide('Games and Performance', 'Cooling'); await calm(); assert.strictEqual(right('Cooler PS5').on, false); assert(!/date and time/.test(sayNow()));
  answers['POST cool?on'] = {...still, cool: true}; asked.length = 0; lineOf('Cooler PS5').props.onPress(); await calm(); assert.deepStrictEqual([asked.join(), right('Cooler PS5').on], ['POST cool?on', true]);
  answers['POST cool?off'] = answers['POST cool?on'] = still; lineOf('Cooler PS5').props.onPress(); await calm(); assert.match(right('Cooler PS5').text, /works harder/); lineOf('Cooler PS5').props.onPress(); await calm(); assert.strictEqual(right('Cooler PS5').on, false); assert.match(right('Cooler PS5').text, /can't be changed/);
  // The counter: the rest only while it shows
  answers['POST fps?on'] = {...still, fps: true}; openSide('Games and Performance', 'FPS Counter'); await calm(); assert(!lineOf('Lowest FPS')); asked.length = 0; lineOf('Show FPS in games').props.onPress(); await calm();
  assert.deepStrictEqual([asked.join(), right('Show FPS in games').on, right('Lowest FPS').on], ['POST fps?on', true, false]); answers['POST heat?on'] = {...still, fps: true, heat: true}; lineOf('Temperature').props.onPress(); await calm(); assert.strictEqual(right('Temperature').on, true); delete answers['GET settings'];
  // Errands of the helper, and what they say
  asked.length = 0; answers['POST backup'] = {ok: false, why: 'no_drive'}; openSide('Backup and Repair', 'Backup and Restore'); lineOf('Back up to USB').props.onPress(); await calm(); assert.match(right('Back up to USB').text, /Connect a USB drive first/); answers['POST backup'] = {ok: true, why: ''}; lineOf('Back up to USB').props.onPress(); await calm(); assert.match(right('Back up to USB').text, /^Saved on your USB drive/);
  Object.assign(moves, {PPSA01111: 'media', tidy: 'on', shop: 'PPSA99000'}); answers['POST restore'] = {ok: true, menu: {background: 'green', PPSA99016: 'hidden', tools: 'on', 'bad id': 'games', PPSA00001: 'games\nx'}};
  asked.length = 0; lineOf('Restore from USB').props.onPress(); await calm(); assert(!asked.includes('POST restore')); lineOf('Press again to restore').props.onPress(); await calm(); assert.deepStrictEqual({...moves}, {background: 'green', PPSA99016: 'hidden', tools: 'on', tidy: 'off'}); assert.match(right('Restore from USB').text, /are back/);
  openSide('Backup and Repair', 'Help and Repair'); await calm(); asked.length = 0; answers['POST restart?menu'] = {ok: false, why: 'open'}; lineOf('Restart the home menu').props.onPress(); await calm(); assert(!asked.join().includes('restart')); lineOf('Press again to restart the home menu').props.onPress(); await calm(); assert.match(right('Restart the home menu').text, /Close the open game/); lineOf('Save logs to USB').props.onPress(); await calm(); assert.match(right('Save logs to USB').text, /doesn't answer/);
  answers['GET about'] = {version: '0.9', firmware: '14.42', model: 'CFI', heat: 54, list: 3}; answers.version = {shadowmount_version: '1.17'}; openSide('About BetterPS5', 'System Information'); await calm(); assert.deepStrictEqual(['BetterPS5', 'PS5 system software', 'Processor temperature', 'ShadowMount+'].map(x => right(x).value), ['0.9', '14.42', '54 °C', '1.17']);
  // Storage: sizes per tab and drive, the tools only when they are shown, and deleting only after the question
  for (const id of Object.keys(moves)) delete moves[id];
  const game = (title_id, title_name, size_bytes, path, managed = false) => ({title_id, title_name, size_bytes, path, managed, icon_url: '/i'});
  answers.storage = {mounts: [{mount_point: '/system', total_bytes: 9e9, available_bytes: 1}, {mount_point: '/mnt/usb1', total_bytes: 33e6, available_bytes: 1}, {mount_point: '/mnt/usb0', total_bytes: 64e9, available_bytes: 60e9}, {mount_point: '/user', total_bytes: 600e9, available_bytes: 300e9}]};
  answers.games = {games: [game('PPSA01111', 'Some Game', 3e9, '/user/app/PPSA01111/app.pkg'), game('CUSA00001', 'Other game', 5e9, '/user/app/CUSA00001/app.pkg'), game('PPSA99000', 'ProsperoStore', 1e8, '/data/homebrew/PPSA99000', true), game('PPSA98766', 'DriftCheck', 2e6, '/data/homebrew/PPSA98766', true), game('FAKE10101', 'ShadowMount+', 1e6, '/data/homebrew/FAKE10101', true), game('PPSA99016', 'ProsperoEden', 1e8, '/mnt/usb0/homebrew/PPSA99016', true)]};
  openSide('Storage', 'Console Storage'); await calm(); assert.deepStrictEqual(['Games', 'Homebrew', 'Media', 'Other'].map(x => right(x).right), ['8.0 GB', '102 MB', '0 MB', '291.9 GB']); assert(!right('Media').press); assert(groupOf('USB Drive') && !groupOf('USB Drive 2')); assert(!/ShadowMount\+/.test(sayNow()));
  // A long list scrolls along with the line you are on, and a short one stays put.
  { const ref = R.useRef, went = [], on = name => lineOf(name).props.onHighlight(); R.useRef = v => ref(v === null ? {scrollTo: x => went.push(x.y)} : v); const few = answers.games.games;
    lineOf('Games').props.onPress(); on('Some Game'); openSide('Storage', 'Console Storage');
    answers.games = {games: Array.from({length: 12}, (_, i) => game('PPSA0000' + (i + 10), 'Long ' + i, 9e9 - i, '/user/app/x/app.pkg'))}; openSide('Storage', 'Console Storage'); await calm(); lineOf('Games').props.onPress();
    ['Long 0', 'Long 3', 'Long 5', 'Long 11'].forEach(on); assert.deepStrictEqual(went, [0, 0, 0, 224, 560]); R.useRef = ref; answers.games = {games: few}; openSide('Storage', 'Console Storage'); await calm(); }
  lineOf('Games').props.onPress(); assert.strictEqual(states[0], 'prune'); assert.deepStrictEqual([right('Other game').ticked, right('Some Game').right], [false, '3.0 GB']); asked.length = 0; lineOf('Delete').props.onPress(); assert.strictEqual(states[0], 'prune');  // nothing chosen
  lineOf('Some Game').props.onPress(); assert.strictEqual(right('Some Game').ticked, true); assert.match(sayNow(), /Selected: 3\.0 GB/); lineOf('Delete').props.onPress(); assert.strictEqual(states[0], 'pruneSure'); assert.match(sayNow(), /Delete Some Game\?\\nThis frees up about 3\.0 GB\.\\n\\nYour saves stay\./); lineOf('Keep it').props.onPress(); assert.deepStrictEqual([states[0], right('Some Game').ticked], ['prune', true]); await calm(); assert.deepStrictEqual(asked, []);
  // An installed game is only taken off, an app's files are deleted first, and one of our store goes through the helper.
  answers['games/uninstall'] = {}; lineOf('Delete').props.onPress(); lineOf('Delete').props.onPress(); await calm(); await calm(); assert.deepStrictEqual(asked.filter(x => /uninst|delete|remove/.test(x)), ['games/uninstall {"title_id":"PPSA01111"}']); assert.match(sayNow(), /Some Game is deleted/); lineOf('OK').props.onPress(); assert.strictEqual(states[0], 'storage');
  answers['GET apps'] = {apps: [{id: 'PPSA98766', ours: true}, {id: 'PPSA99000', ours: false}]}; answers['POST remove?id=PPSA98766'] = {id: '', waiting: [], ended: {PPSA98766: {kind: 'remove', why: ''}}}; answers['games/delete'] = {job_id: 7}; answers['games/storage/status'] = b => ({active: false, state: b.job_id === 7 ? 'completed' : 'idle'});
  groupOf('Console Storage').onFocus(); await calm(); lineOf('Homebrew').props.onPress(); lineOf('DriftCheck').props.onPress(); lineOf('ProsperoStore').props.onPress(); lineOf('Delete').props.onPress(); assert.match(sayNow(), /Delete 2 apps\?/); asked.length = 0; lineOf('Delete').props.onPress(); for (let k = 0; k < 6; k++) await calm();
  assert.deepStrictEqual(asked.filter(x => /uninst|delete|remove/.test(x)), ['games/delete {"title_id":"PPSA99000","confirm":true}', 'games/uninstall {"title_id":"PPSA99000"}', 'POST remove?id=PPSA98766']); assert.match(sayNow(), /All 2 are deleted/); lineOf('OK').props.onPress();
  // Delete in a tile's Options: Sony's leaves the folder of a homebrew app and the mounter brings it back, so those get our question. Games and installed packages keep Sony's.
  { const was = installed, binned = async id => (await r(11).fetchExperienceOptionsByTitleId(id)).pop(), ends = async () => { for (let k = 0; k < 8; k++) await calm(); };
    installed = row(['PPSA99000 ProsperoStore', 'PPSA98766 DriftCheck', 'PPSA99058 Lost App', 'FAKE00000 Homebrew Launcher', 'PPSA01111 Some Game', 'NPXS40071 Game Library']); installed.forEach(x => { x.icon0PathWithTs = (x.titleId === 'FAKE00000' ? '/user/appmeta/' : '/user/app/') + x.titleId + '/icon0.png?ts=1'; }); await all(); states[0] = null;
    for (const id of ['PPSA01111', 'FAKE00000', 'NPXS40071']) assert.strictEqual((await binned(id)).id, 'MENU_ID_APPLICATION_DELETE');
    moves.PPSA99000 = 'games'; const ours = await binned('PPSA99000'); delete moves.PPSA99000; assert.deepStrictEqual([ours.id, ours.actionUrl], ['betterps5-delete', 'betterps5:delete?PPSA99000']);
    asked.length = 0; press(ours.actionUrl); assert.strictEqual(states[0], 'pruneSure'); assert.match(sayNow(), /Looking/); assert(!lineOf('Delete')); await ends(); assert.match(sayNow(), /Delete ProsperoStore\?\\nThis frees up about 100 MB\./);
    lineOf('Keep it').props.onPress(); assert.strictEqual(states[0], null); assert(!asked.some(x => /uninst|delete|remove/.test(x)));
    press(ours.actionUrl); await ends(); goBack(); assert.strictEqual(states[0], null);
    press(ours.actionUrl); await ends(); asked.length = 0; lineOf('Delete').props.onPress(); await ends(); assert.deepStrictEqual(asked.filter(x => /uninst|delete|remove/.test(x)), ['games/delete {"title_id":"PPSA99000","confirm":true}', 'games/uninstall {"title_id":"PPSA99000"}']);
    assert.match(sayNow(), /ProsperoStore is deleted/); lineOf('OK').props.onPress(); assert.strictEqual(states[0], null);
    answers['POST remove?id=PPSA98766'].ended.PPSA98766.why = 'open'; say({bin: 'PPSA98766'}); await ends(); lineOf('Delete').props.onPress(); await ends(); assert.match(sayNow(), /Couldn't delete DriftCheck\.\\nClose it first/); answers['POST remove?id=PPSA98766'].ended.PPSA98766.why = '';  // asked by the library
    press((await binned('PPSA99058')).actionUrl); await ends(); assert.match(sayNow(), /couldn't find the files of Lost App/); assert(!lineOf('Delete')); lineOf('OK').props.onPress(); assert.strictEqual((await binned('PPSA99058')).id, 'MENU_ID_APPLICATION_DELETE');  // then Sony's takes the tile off
    const list = answers.games; delete answers.games; press(ours.actionUrl); await ends(); assert.match(sayNow(), /can't reach ShadowMount/); answers.games = list; installed = was; await all(); openSide('Storage', 'Console Storage'); await calm(); }
  answers['games/delete'] = {http: 409, error_reason: 'game_active'}; await calm(); lineOf('Homebrew').props.onPress(); lineOf('ProsperoStore').props.onPress(); lineOf('Delete').props.onPress(); asked.length = 0; lineOf('Delete').props.onPress(); for (let k = 0; k < 4; k++) await calm(); assert(!asked.some(x => /uninstall/.test(x))); assert.match(sayNow(), /Couldn't delete ProsperoStore\.\\nClose it first/);
  delete answers.games; openSide('Storage', 'Console Storage'); await calm(); assert.match(sayNow(), /can't reach ShadowMount/); states[0] = null; for (const x of ['storage', 'GET apps', 'GET about', 'version', 'games/delete', 'games/uninstall', 'games/storage/status', 'POST backup', 'POST restore', 'POST restart?menu']) delete answers[x];
  for (const id of Object.keys(moves)) delete moves[id]; installed = all4;

  // Install from USB, with the shapes the installer gave on the console
  const text = () => { const find = x => !x ? [] : Array.isArray(x) ? x.flatMap(find) : typeof x === 'string' ? [x] : x.props ? find(x.props.kids).concat(x.props.row ? [x.props.row.name + '|' + x.props.row.right] : [], x.props.title ? ['[' + x.props.title + ']'] : []) : []; return find(draw().kids).join('\n'); };
  const idle = {state: 'idle', active: false, operation: ''}, pkg = (name, kind, more) => ({name: name + '.pkg', path: '/mnt/usb0/' + name + '.pkg', directory: false, installable: true, size_bytes: 2.5e9, title_id: 'CUSA00001', title_name: name, kind, installed: false, base_installed: false, ...more});
  const drive = (roots, files) => { answers.packages = ({path}) => path ? files[path] && {entries: files[path]} || {http: 403, error: 'Permission denied'} : {roots, entries: []}; };
  answers['games/storage/status'] = idle; const usbOpen = async () => { usbB.onPress(); await settle(); await settle(); return text(); };
  delete answers['games/storage/status']; assert.match(await usbOpen(), /can't reach ShadowMount/); answers['games/storage/status'] = idle;
  drive(['/data'], {}); assert.match(await usbOpen(), /Connect a USB drive/);
  drive(['/data', '/mnt/usb0'], {'/mnt/usb0': [{name: 'games', path: '/mnt/usb0/games', directory: true, installable: false}]}); assert.match(await usbOpen(), /nothing to install/);  // the folder can't be read, the page still answers
  drive(['/data', '/mnt/usb0'], {'/mnt/usb0': [pkg('Add', 'dlc'), pkg('Lone', 'patch', {title_id: 'CUSA00009'}), pkg('Broken', '', {installable: false}), {name: 'sub', path: '/mnt/usb0/sub', directory: true}, {name: 'PPSA99000', path: '/mnt/usb0/PPSA99000', directory: true, source_type: 'folder'}], '/mnt/usb0/sub': [pkg('Game', 'base'), pkg('Copy', 'base'), pkg('Old', 'base', {title_id: 'CUSA00002', installed: true})]});
  asked.length = 0; const seen = await usbOpen(); assert.match(seen, /Install everything\|2 files, 5\.0 GB/); assert(!asked.some(x => /PPSA99000/.test(x)));  // a mounted app's folder is no place for packages
  assert.match(seen, /Lone\|Needs the game first/); assert.match(seen, /Broken\|Damaged/); assert.match(seen, /Old\|Installed/); assert.match(seen, /Add\|Needs the game first/);
  assert.strictEqual(right('Old').text, undefined); moves.filenames = 'on'; assert.strictEqual(right('Old').text, 'Old.pkg'); delete moves.filenames;  // the file only with its switch
  { const was = answers.packages; drive(['/mnt/usb0'], {'/mnt/usb0': [pkg('Single', 'base')]}); await usbOpen(); assert(right('Single'), 'a line, not a button'); answers.packages = was; await usbOpen(); }
  { const drawn = lineOf('Old').type(lineOf('Old').props); const all = JSON.stringify(drawn); assert.match(all, /"fontSize":36/); assert.match(all, /Old, Game, Installed/); }
  asked.length = 0; for (const x of ['Lone', 'Broken', 'Old']) lineOf(x).props.onPress(); await settle(); assert.deepStrictEqual(asked, []);  // nothing happens
  { const was = answers.packages; drive(['/mnt/usb0'], {'/mnt/usb0': [pkg('Twin', 'base', {version: '01.00'}), pkg('Twin', 'base', {path: '/mnt/usb0/b.pkg', version: '01.05'}), pkg('One', 'base', {version: '02.00'})]});
    const twins = await usbOpen(); assert(lineOf('One'));  assert.match(twins, /Twin\|Version 01\.00, 2\.5 GB/); assert.match(twins, /Twin\|Version 01\.05, 2\.5 GB/); assert.match(twins, /One\|2\.5 GB/); answers.packages = was; await usbOpen(); asked.length = 0; }  // same name: the version tells them apart
  answers['packages/queue'] = {queue_running: false}; const busy = {state: 'installing', active: true, operation: 'install', job_id: 7, cancellable: true, cancel_requested: false, title_name: 'Copy', progress_percent: 50, queue_total: 2, queue_completed: 0}; answers['games/storage/status'] = busy;
  lineOf('Install everything').props.onPress(); await settle(); await settle(); await settle(); assert.deepStrictEqual(asked.slice(0, 4), ['packages/queue {"action":"clear","only_if_idle":true}', 'packages/queue {"action":"add","path":"/mnt/usb0/Copy.pkg"}', 'packages/queue {"action":"add","path":"/mnt/usb0/Add.pkg"}', 'packages/queue {"action":"start"}']);
  assert.match(text(), /Installing Copy\n1 of 2/); answers['games/storage/cancel'] = {}; lineOf('Stop').props.onPress(); await settle(); assert(asked.includes('games/storage/cancel {"job_id":7}'));
  const tick = async () => { const next = timers.filter(x => x[1] === 1000); timers.length = 0; next.forEach(x => x[0]()); await settle(); }; lineOf('Close').props.onPress(); asked.length = 0; await tick(); assert.deepStrictEqual(asked, []);  // closed: it stops asking
  assert.match(await usbOpen(), /Installing Copy/); answers['games/storage/status'] = {...busy, active: false, state: 'completed'}; await tick(); assert.match(text(), /Copy is installed/);  // opened again: still there, and then done
  answers['games/storage/status'] = busy; await usbOpen(); answers['games/storage/status'] = {...busy, active: false, state: 'failed', native_status: 0x80B2116F | 0, result_error_reason: '', result_error: 'Input/output error'};
  await tick(); assert.match(text(), /Couldn't install Copy\.\nThe PS5 refused the file[^]*Error 0x80B2116F/);
  answers['games/storage/status'] = idle; await usbOpen(); answers['packages/install'] = {http: 409, error: 'busy', error_reason: 'game_active'}; lineOf('Game').props.onPress(); await settle(); await settle(); assert.match(text(), /Close the open game/); lineOf('OK').props.onPress(); await settle(); gear.onPress();

  {
  // Homebrew and payloads from the drive: our helper finds and installs them, before the packages
  const stick = (kind, name, more) => ({kind, name, path: '/mnt/usb0/' + name + (kind === 'payload' ? '.elf' : '.zip'), size: 4e7, installed: false, update: false, why: '', icon: '', ...more});
  const many = async () => { for (let k = 0; k < 12; k++) await settle(); }, onward = async () => { const next = timers.filter(x => x[1] === 1000); timers.length = 0; next.forEach(x => x[0]()); await many(); };
  drive(['/mnt/usb0'], {'/mnt/usb0': [pkg('Game', 'base'), pkg('Tool', 'base', {title_id: 'PPSA98766'})]});
  answers['GET usb'] = {found: [stick('payload', 'nanoDNS'), stick('payload', 'nexHEN', {why: 'menu'}), stick('payload', 'Here', {installed: true}), stick('homebrew', 'Radio', {id: 'PPSA90001', version: '01.000.000'}), stick('homebrew', 'Radio', {id: 'PPSA90001', version: '01.002.000', path: '/mnt/usb0/new.zip', icon: 'file:///i.png'}), stick('homebrew', 'Newer', {id: 'PPSA90002', version: '2', update: true})]};
  { await usbOpen(); await many(); const seen = text(); const kind = name => right(name).label; assert.deepStrictEqual(['Game', 'nanoDNS', 'Radio', 'Tool'].map(kind), ['Game', 'Payload', 'Homebrew', 'Homebrew']); assert.match(seen, /Install everything\|5 files/);
    assert.match(seen, /nexHEN\|Clashes with BetterPS5/); assert.match(seen, /Here\|Added/); assert.match(seen, /Radio\|Version 01\.002\.000, 40 MB/); assert.match(seen, /Newer\|Update, 40 MB/);
    asked.length = 0; for (const x of ['nexHEN', 'Here']) lineOf(x).props.onPress(); await many(); assert.deepStrictEqual(asked, []); assert.match(JSON.stringify(lineOf('nanoDNS').type(lineOf('nanoDNS').props)), /nanoDNS, Payload, 40 MB/); }
  moves.tidy = 'on'; timers.length = 0; answers['POST payload/add'] = {ok: true, why: ''}; answers['POST usb/wipe'] = {ok: true, why: ''}; answers['POST usb/install'] = {ok: true, why: ''};
  let job = {id: 'PPSA90002', step: 'unpacking', done: 1, total: 4, waiting: [], ended: {}}; answers['GET status'] = () => job;
  lineOf('Install everything').props.onPress(); await many(); assert.match(text(), /Installing Newer/); assert(lineOf('Stop')); assert.deepStrictEqual(asked.filter(x => /POST|queue/.test(x)), ['POST usb/install {"path":"/mnt/usb0/Newer.zip"}']);
  lineOf('Close').props.onPress(); await usbOpen(); await many(); assert.match(text(), /Installing Newer/);  // closed and opened again: still at it
  job = {...job, id: 'PPSA90001', ended: {PPSA90002: {why: 'broken'}}}; await onward(); assert.match(text(), /Installing Radio/);  // one that fails doesn't stop the rest
  answers['packages/queue'] = {job_id: 9}; answers['games/storage/status'] = {...idle, state: 'completed', job_id: 9}; job = {...job, id: '', ended: {PPSA90001: {why: ''}}}; await onward(); await many();
  assert.deepStrictEqual(asked.filter(x => /POST|queue/.test(x)), ['POST usb/install {"path":"/mnt/usb0/Newer.zip"}', 'POST usb/install {"path":"/mnt/usb0/new.zip"}', 'POST usb/wipe {"path":"/mnt/usb0/new.zip"}', 'POST payload/add {"path":"/mnt/usb0/nanoDNS.elf"}', 'POST usb/wipe {"path":"/mnt/usb0/nanoDNS.elf"}',
    'packages/queue {"action":"clear","only_if_idle":true}', 'packages/queue {"action":"add","path":"/mnt/usb0/Game.pkg"}', 'packages/queue {"action":"add","path":"/mnt/usb0/Tool.pkg"}', 'packages/queue {"action":"start"}']);
  assert.match(text(), /4 files are installed\.[^]*Couldn't install Newer\.\nThe file is damaged/); delete moves.tidy;
  // The helper doesn't answer for a moment: the install goes on. When it stays silent, it says so.
  for (const back of [true, false]) {
    answers['games/storage/status'] = idle; await usbOpen(); await many(); job = {id: 'PPSA90002', step: 'unpacking', done: 1, total: 4, waiting: [], ended: {}}; lineOf('Newer').props.onPress(); await many(); assert.match(text(), /Installing Newer/);
    delete answers['GET status']; for (let k = 0; k < 9; k++) { await onward(); assert.match(text(), /Installing Newer/); }
    if (back) { answers['GET status'] = () => job; await onward(); delete answers['GET status']; for (let k = 0; k < 9; k++) await onward(); answers['GET status'] = () => job; job = {...job, id: '', ended: {PPSA90002: {why: ''}}}; }
    await onward(); await many(); assert.match(text(), back ? /Newer is installed/ : /Couldn't install Newer/); answers['GET status'] = () => job;
  }
  answers['games/storage/status'] = idle; await usbOpen(); await many(); answers['POST payload/add'] = {ok: false, why: 'space'}; lineOf('nanoDNS').props.onPress(); await many(); assert.match(text(), /Couldn't install nanoDNS\.\nThere isn't enough space/);
  await usbOpen(); await many(); answers['POST payload/add'] = {ok: true, why: ''}; lineOf('nanoDNS').props.onPress(); await many(); assert.match(text(), /nanoDNS is installed\.\n\nYou start payloads in Settings/);
  await usbOpen(); await many(); job = {id: 'PPSA90002', step: 'unpacking', done: 1, total: 4, waiting: [], ended: {}}; answers['POST stop?id=PPSA90002'] = {}; lineOf('Newer').props.onPress(); await many(); lineOf('Stop').props.onPress(); job = {...job, id: '', ended: {PPSA90002: {why: 'stopped'}}}; await onward(); await many(); assert.match(text(), /Install everything/);
  delete answers['GET usb']; await usbOpen(); await many(); assert(right('Game'));  // without our helper the packages are still there

  // Payloads in Settings
  const load = (name, more) => ({path: '/data/pldmgr/payloads/repo/' + name + '/x.elf', name, version: '', size: 1e6, where: 'ps5', running: false, why: '', ...more});
  let loads = [load('nexHEN', {why: 'menu'}), load('Stick', {where: 'usb', path: '/mnt/usb0/Stick.elf'}), load('nanoDNS', {version: 'v0.4a'}), load('ftpsrv', {running: true})], starting = '', bad = ''; answers['GET payloads'] = () => ({payloads: loads.map(x => ({...x})), starting, failed: bad});
  for (const x of ['start', 'stop', 'remove', 'add']) answers['POST payload/' + x] = {ok: true, why: ''};
  openSide('Store and Installing', 'Payloads'); await calm(); { const rows = sidesOf().props.sides.find(x => x.name === 'Payloads').rows; assert.deepStrictEqual(rows.map(x => x.name + '|' + x.right), ['ftpsrv|Running', 'nanoDNS|', 'Stick|On USB drive', 'nexHEN|']); assert(rows.some(x => x.text === 'Version 0.4a')); }
  lineOf('nexHEN').props.onPress(); assert.match(sayNow(), /doesn't start this one[^]*crash the PS5/); assert(!lineOf('Start') && lineOf('Delete')); goBack(); assert.strictEqual(states[0], 'installing');
  timers.length = 0; asked.length = 0; lineOf('nanoDNS').props.onPress(); lineOf('Start').props.onPress(); await calm(); assert.match(sayNow(), /Starting nanoDNS/); starting = load('nanoDNS').path; await onward(); assert.match(sayNow(), /Starting nanoDNS/); starting = ''; loads[2].running = true; await onward(); assert.match(sayNow(), /nanoDNS is running\./); assert.strictEqual(asked.filter(x => /^POST/.test(x)).join(), 'POST payload/start {"path":"/data/pldmgr/payloads/repo/nanoDNS/x.elf"}');
  lineOf('OK').props.onPress(); lineOf('nanoDNS').props.onPress(); loads[2].running = false; lineOf('Stop').props.onPress(); await calm(); assert.match(sayNow(), /nanoDNS is stopped[^]*after a restart/); lineOf('OK').props.onPress();
  lineOf('nanoDNS').props.onPress(); lineOf('Start').props.onPress(); await calm(); bad = load('nanoDNS').path; await onward(); assert.match(sayNow(), /couldn't be started/); bad = ''; lineOf('OK').props.onPress();
  lineOf('nanoDNS').props.onPress(); lineOf('Start').props.onPress(); await calm(); await onward(); assert.match(sayNow(), /has already ended/); lineOf('OK').props.onPress();
  lineOf('ftpsrv').props.onPress(); answers['POST payload/stop'] = {ok: false, why: 'stuck'}; lineOf('Stop').props.onPress(); await calm(); assert.match(sayNow(), /ftpsrv doesn't stop/); lineOf('OK').props.onPress();
  lineOf('ftpsrv').props.onPress(); lineOf('Delete').props.onPress(); assert.match(sayNow(), /Delete ftpsrv[^]*keeps running[^]*Payload Manager/); lineOf('Keep it').props.onPress(); lineOf('Delete').props.onPress(); asked.length = 0; loads = loads.slice(0, 3); lineOf('Delete').props.onPress(); await calm(); assert.match(sayNow(), /ftpsrv is deleted/); assert.match(asked.filter(x => /^POST/.test(x)).join(), /^POST payload\/remove/); lineOf('OK').props.onPress(); await calm(); assert(!lineOf('ftpsrv'));
  lineOf('nanoDNS').props.onPress(); loads[2].running = true; goBack(); await calm(); assert.strictEqual(sidesOf().props.sides.find(x => x.name === 'Payloads').rows.find(x => x.name === 'nanoDNS').right, 'Running');  // looked again on the way back
  loads[2].running = false; lineOf('nanoDNS').props.onPress(); await calm(); assert(lineOf('Start')); goBack(); await calm();
  lineOf('Stick').props.onPress(); assert(!lineOf('Delete')); lineOf('Copy to this PS5').props.onPress(); await calm(); assert.match(sayNow(), /Stick is on your PS5 now/); lineOf('OK').props.onPress();
  delete answers['GET payloads']; openSide('Store and Installing', 'Payloads'); await calm(); assert.match(sayNow(), /helper isn't running/); states[0] = null; for (const x of ['GET status', 'POST usb/install', 'POST usb/wipe', 'POST payload/add', 'POST payload/start', 'POST payload/stop', 'POST payload/remove']) delete answers[x]; gear.onPress();
  }

  // A new BetterPS5: the question comes once and never over a page, the download goes on when the page is closed, and then comes the second one.
  { const up = (step, more) => ({now: '0.9', step, why: '', version: '1.0', news: 'Faster', size: 100, done: 0, ask: false, ...more}), on = ms => { const own = timers.filter(x => x[1] === ms).pop(); timers.length = 0; own[0](); return calm(); };
    states[0] = null; answers['GET about'] = {version: '0.9'}; answers['POST update?asked'] = {}; answers['GET update'] = up('offer', {ask: true}); draw();
    openSide('About BetterPS5', 'Updates'); await calm(); await on(15000); assert.strictEqual(states[0], 'about'); assert(lineOf('Update to version 1.0'));  // a page is open
    const box = () => JSON.stringify(draw().kids).includes('rgb(17,20,26)'); states[0] = null; draw(); asked.length = painted.length = 0; await on(15000); assert.strictEqual(states[0], 'update'); assert(box()); assert.deepStrictEqual(painted, []);  // a small window, the home screen stays behind it
    assert(asked.includes('POST update?asked')); assert.match(text(), /BetterPS5 1\.0 is ready\. You have version 0\.9\.\nFaster\n\[Update\]\n\[Later\]/);
    lineOf('Later').props.onPress(); assert.strictEqual(states[0], null); answers['GET update'] = up('offer'); draw(); await on(15000); assert.strictEqual(states[0], null);
    openSide('About BetterPS5', 'Updates'); await calm(); painted.length = 0; lineOf('Update to version 1.0').props.onPress(); assert(!box()); assert.strictEqual(states[0], 'update'); answers['POST update?get'] = answers['GET update'] = up('downloading', {done: 25}); lineOf('Update').props.onPress(); await calm(); assert.match(text(), /Downloading BetterPS5 1\.0[^]*\[Close\]/);
    lineOf('Close').props.onPress(); assert.strictEqual(states[0], 'about'); states[0] = null; draw(); await on(1000); assert.strictEqual(states[0], null); answers['GET update'] = up('ready', {ask: true}); await on(1000); assert.strictEqual(states[0], 'update'); assert.match(text(), /is downloaded[^]*\[Load it now\]\n\[Later\]/);
    for (const [why, says] of [['open', /Close the open game/], ['busy', /being installed/], ['gone', /Restart the PS5/]]) { answers['POST update?load'] = {ok: false, why}; lineOf(why === 'open' ? 'Load it now' : 'Try again').props.onPress(); await calm(); assert.match(text(), says); }
    answers['POST update?load'] = {ok: true, why: ''}; lineOf('Try again').props.onPress(); await calm(); assert.match(text(), /Loading BetterPS5 1\.0\.\.\.[^]*\[Close\]/); await on(60000); assert.match(text(), /didn't work[^]*\[Try again\]/); goBack(); assert.strictEqual(states[0], null);
    for (const [now, says] of [[up('none'), /newest version of BetterPS5, 0\.9\./], [up('failed', {why: 'network'}), /internet[^]*\[Try again\]/], [up('failed', {why: 'test'}), /test version[^.]*\.[^[]*\[Close\]$/], [up('looking'), /Looking/]]) {
      answers['GET update'] = up('none'); openSide('About BetterPS5', 'Updates'); await calm(); answers['POST update?look'] = now; lineOf('Look for a new version').props.onPress(); await calm(); assert.match(text(), says); }
    answers['GET update'] = up('bad'); openSide('About BetterPS5', 'Updates'); await calm(); lineOf('Look for a new version').props.onPress(); assert.match(text(), /1\.0 didn't start properly, so you have version 0\.9 again/); answers['POST update?again'] = up('ready'); lineOf('Try it again').props.onPress(); await calm(); assert(lineOf('Load it now'));
    delete answers['GET update']; delete answers['GET about']; states[0] = null; draw(); timers.length = 0; asked.length = 0; }

  // The store, with the answers store/helper.cpp gives. Its parts keep their own state, so they are drawn all the way down.
  states[0] = null; timers.length = 0;
  let drawn = 0; const kept = {}, alive = new Set(), grow = (x, way) => {
    if (!x || typeof x !== 'object') return x;
    if (Array.isArray(x)) return x.map((y, i) => grow(y, way + '/' + (y && y.key || i)));
    if (typeof x.type !== 'function') return {...x, props: {...x.props, kids: grow(x.props.kids, way + '.' + x.type)}};
    const own = kept[way += '>' + x.type.name] = kept[way] || [], old = [R.useState, R.useRef, R.useEffect]; let n = 0;
    R.useState = v => { const i = n++; if (!(i in own)) own[i] = v; return [own[i], f => { const was = own[i]; own[i] = typeof f === 'function' ? f(was) : f; drawn += own[i] !== was; }]; };
    R.useRef = v => { const i = n++; return own[i] = own[i] || {current: v}; }; R.useEffect = f => { const i = n++; if (!own[i]) { own[i] = true; (own.undo = own.undo || []).push(f()); } }; alive.add(way);
    const out = x.type({...x.props, children: x.props.kids}); [R.useState, R.useRef, R.useEffect] = old; return grow(out, way);
  };
  const shopTree = () => { alive.clear(); const tree = grow(draw().kids, 'shop'); Object.keys(kept).filter(way => !alive.has(way)).forEach(way => { (kept[way].undo || []).forEach(f => f && f()); delete kept[way]; }); return tree; }, every = (x, f, out = []) => { if (Array.isArray(x)) x.forEach(y => every(y, f, out)); else if (x && x.props) { if (f(x)) out.push(x); every(x.props.kids, f, out); } return out; };
  const SIZES = [72, 54, 45, 36, 30, 27, 24, 21, 18, 15];  // any other size reloads the home screen
  const shopText = () => { every(shopTree(), x => x.props.style && x.props.style.fontSize).forEach(x => assert(SIZES.includes(x.props.style.fontSize), 'text size ' + x.props.style.fontSize)); const find = x => Array.isArray(x) ? x.flatMap(find) : typeof x === 'string' ? [x] : x && x.props ? (x.props.title ? ['[' + x.props.title + ']'] : []).concat(find(x.props.kids)) : []; return find(shopTree()).join('\n'); };
  const thing = (name, last) => { const all = every(shopTree(), x => x.props.onPress && (x.props.accessibilityLabel === name || x.props.title === name)); return all[last ? all.length - 1 : 0]; };
  const keyOn = name => { const root = every(shopTree(), x => x.props.onSquareKeyDown)[0]; root.props[name]({keyEventType: 'Down'}); root.props[name]({keyEventType: 'Up'}); };
  const bar1 = () => { const all = every(shopTree(), x => x.props.style && x.props.style.height === 8); return all.length ? Math.round(100 * all[1].props.style.width / all[0].props.style.width) : null; };
  const half = async () => { const next = timers.filter(x => x[1] === 500); timers.length = 0; next.forEach(x => x[0]()); await settle(); }, shopOpen = async () => { timers.length = 0; storeB.onPress(); await settle(); await settle(); return shopText(); };
  const list = JSON.parse(read('test_apps.json')), clash = 'PPSA97310', miner = 'PPSA58001', job = (step, done, total, more) => { answers['GET status'] = {step, id: step === 'idle' ? '' : clash, kind: 'install', done: done || 0, total: total || 0, waiting: [], ended: {}, ...more}; }, over = (why, kind = 'install', id = clash) => job('idle', 0, 0, {ended: {[id]: {kind, why}}});
  const flags = more => { answers['GET open'] = answers['GET apps'] = () => structuredClone({...list, free: 412e9, apps: list.apps.map(x => ({...x, installed: false, ours: false, update: false, ...more[x.id]}))}); }, here = {installed: true, ours: true}, old = {...here, update: true};
  assert.match(await shopOpen(), /store isn't running/); thing('Close').props.onPress(); assert.strictEqual(states[0], null);  // no helper
  answers['GET open'] = () => structuredClone({...list, ideas: [{name: 'Odd', text: '', apps: ['PPSA00000', clash]}].concat(list.ideas)}); job('idle');  // names an app that isn't on the list
  assert.match(await shopOpen(), /^Discover\nGames\n[^]*New and updated\nProsperoLight\nSuggests[^\n]*\n[^]*Popular\n1\nRetroArch\n[^]*Odd\nGridClash\nPush the other[^\n]*\nPlay together\nGames for two[^\n]*\nSee all 5$/); assert(!/work well|Because|Our picks/.test(shopText()));  // nothing to ask, and nothing installed to go by
  // The real list: everyone sees every app.
  const real = JSON.parse(read('../store/apps.json')), few = answers['GET open'], shopAll = async (more = {}) => { answers['GET open'] = () => structuredClone({...real, apps: real.apps.map(x => ({...x, installed: false, ...more[x.id]}))}); await shopOpen(); let all = 0; for (let i = 0; i < 4; ++i) { keyOn('onRKeyDown'); const filter = every(shopTree(), x => x.props.onPress && / All$/.test(x.props.accessibilityLabel || ''))[0]; filter.props.onPress(); all += +shopText().match(/\nAll\n(\d+)/)[1]; keyOn('onBackKeyDown'); } storeB.onPress(); return all; };
  assert(real.apps.length > 250); assert.strictEqual(await shopAll(), real.apps.length);
  // A hundred icons at once come in any order, so they come row by row. What an app needs is next to its size, or it is cut off.
  await shopOpen(); keyOn('onRKeyDown'); { const icons = () => every(shopTree(), x => x.props.source && x.props.source.uri && x.props.style.width === 228).length, tiles = every(shopTree(), x => x.props.onFocus && x.props.style && x.props.style.width === 228); assert.strictEqual(tiles.length, 56); assert.strictEqual(icons(), 28); every(shopTree(), x => x.props.onLayout).forEach((x, i) => x.props.onLayout({nativeEvent: {layout: {x: 0, y: i, width: 228, height: 300}}})); shopTree(); drawn = 0; tiles[21].props.onFocus(); assert.strictEqual(icons(), 56); assert(drawn > 0 && drawn < 40, drawn); tiles[0].props.onFocus(); assert.strictEqual(icons(), 56); }
  // A list with more filters than fit: it stays on the screen, and scrolls along so the one you are on can be seen.
  for (const name of ['Games', 'Tools', 'Media']) {
    thing(name).props.onPress(); every(shopTree(), x => x.props.onPress && / All$/.test(x.props.accessibilityLabel || ''))[0].props.onPress();
    const tree = shopTree(), box = every(tree, x => x.type === 'ScrollView' && x.props.focusable === false)[0], seen = box.props.style.height, lines = every(box.props.kids, x => x.props.onDownKeyDown); let y = 0, on = 0;
    assert(lines.length === (name === 'Media' ? 7 : lines.length) && 246 + 24 + seen <= 1020 && seen <= 68 * lines.length, name); assert.strictEqual(name === 'Media', seen === 68 * lines.length);
    box.props.ref.current = {scrollTo: to => { y = to.y; }}; every(box.props.kids, x => typeof x.props.ref === 'function').forEach((x, i) => x.props.ref({focus: () => { on = i; }}));
    const way = lines.map((x, i) => [x.props.onDownKeyDown, Math.min(i + 1, lines.length - 1)]).concat(lines.map((x, i) => [x.props.onUpKeyDown, Math.max(i - 1, 0)]).reverse());
    for (const [press, to] of way) { press({keyEventType: 'Down'}); press({keyEventType: 'Up'}); assert.strictEqual(on, to); assert(68 * on >= y && 68 * (on + 1) <= y + seen, name + ' ' + on + ' is out of sight'); }
    const last = lines.length - 1; lines[last].props.onPress(); const again = () => every(shopTree(), x => x.type === 'ScrollView' && x.props.focusable === false)[0];  // opens on the one that is chosen, which can only scroll when it is drawn
    every(shopTree(), x => x.props.onPress && /^(Genre|Type): /.test(x.props.accessibilityLabel || ''))[0].props.onPress(); y = 0; again().props.ref.current = {scrollTo: to => { y = to.y; }}; again().props.onLayout(); assert.strictEqual(y, 68 * lines.length - seen); thing('All').props.onPress();
    every(shopTree(), x => x.props.onPress && / All$/.test(x.props.accessibilityLabel || ''))[0].props.onPress();
    keyOn('onBackKeyDown');
  }
  storeB.onPress(); answers['GET open'] = few; await shopOpen();
  // The top follows the tile, and Square installs that one.
  thing('Lantern Miner').props.onFocus(); assert.match(shopText(), /Lantern Miner\nClimb through[^\n]*\nPlayers: 1\n28 MB\nSee more\nInstall/); thing('Play together').props.onFocus(); assert(!/See more/.test(shopText())); assert.strictEqual(every(shopTree(), x => x.props.style && x.props.style.top === 136).length, 1);
  asked.length = 0; keyOn('onSquareKeyDown'); assert.deepStrictEqual(asked, []);  // an idea can't be installed
  // More comes while you go down: the banner is in the second part, then come the third and fourth. At the end every app, and no more after that.
  const place = (x, y) => ({nativeEvent: {layout: {x: 0, y, width: 100, height: x}}}), below = label => { const own = every(shopTree(), x => x.props.onLayout && JSON.stringify(x.props.kids).includes(label)); own.forEach((x, i) => x.props.onLayout(place(400, 2000))); const last = every(shopTree(), x => x.props.accessibilityLabel === label).pop(); last.props.onFocus(); return shopText(); };
  assert(!/A quiet evening|Music on the TV/.test(shopText())); assert.match(below('Play together'), /Music on the TV\nRadio[^]*A quiet evening\n[^]*|Music on the TV/); for (const x of ['Afterglow', 'A quiet evening', 'SwanStationPS5', 'Small and quick', 'ProsperoLight', 'Check your gear']) below(x); assert.match(shopText(), /Check your gear\n[^]*See all 3\nAll apps\nAfterglow\n[^]*Syobon Action\nPlayers: 1$/);
  keyOn('onLKeyDown'); keyOn('onLKeyDown'); assert.match(shopText(), /Type: All\nSort by: Most popular\nDriftCheck/); keyOn('onRKeyDown'); keyOn('onRKeyDown'); keyOn('onRKeyDown'); assert.match(shopText(), /Genre: All\nSort by: Most popular\nPixel Museum/);
// The two buttons open a list. A choice or Circle closes it, L1 and R1 wait, and there is a way out of every filter.
  thing('Genre: All').props.onPress(); assert.match(shopText(), /\nAll\n12\nAction\n2\nAdventure\n3\nMusic\n1\nPlatform\n2\nPuzzle and board\n3\nSports\n2\nTwo or more players\n5$/); keyOn('onRKeyDown'); assert.match(shopText(), /Genre: All[^]*\nAction\n2/);
  thing('Puzzle and board').props.onPress(); assert.match(shopText(), /Genre: Puzzle and board\nSort by: Most popular\nSudokuZen\nPlayers: 1\nProsperoLichess\nPlayers: 1\nProsperoPuzzles\nPlayers: 1$/);
  thing('Sort by: Most popular').props.onPress(); assert.match(shopText(), /\nMost popular\nNewest\nA to Z$/); keyOn('onBackKeyDown'); assert.match(shopText(), /Sort by: Most popular\nSudokuZen/); assert.strictEqual(states[0], 'store');
  thing('Sort by: Most popular').props.onPress(); thing('A to Z').props.onPress(); assert.match(shopText(), /Sort by: A to Z\nProsperoLichess/); thing('Genre: Puzzle and board').props.onPress(); thing('All').props.onPress(); assert.match(shopText(), /Genre: All\nSort by: A to Z\nGoldenNote/); thing('Sort by: A to Z').props.onPress(); thing('Most popular').props.onPress();
  thing('GridClash').props.onPress(); assert.match(shopText(), /^[^]*Store\nGridClash\nPush the other cars[^]*\[Install\]\nPlayers\n1 to 8\nSize\n125 MB\nVersion\n1\.2\.1\nMade by\nComatron/);
  keyOn('onRKeyDown'); assert.match(shopText(), /^Store\nGridClash/); keyOn('onBackKeyDown'); assert.match(shopText(), /Genre: All/); assert.strictEqual(states[0], 'store');  // no pictures: L1 and R1 do nothing. Circle goes back to where you were
  // L1 and R1 go through the pictures of an app, first the small ones, then on the whole screen. They stop at both ends.
  thing('Suds & Sorcery').props.onPress(); const swiped = [], full = () => (/(\d) of 5/.exec(shopText()) || [])[1]; every(shopTree(), x => x.props.ref).forEach(l => { const child = JSON.stringify(l.props.kids).match(/"accessibilityLabel":"(Picture \d)"/); if (child && l.props.ref) l.props.ref({focus: () => { swiped.push(child[1]); thing(child[1]).props.onFocus(); }}); });
  keyOn('onLKeyDown'); keyOn('onRKeyDown'); keyOn('onRKeyDown'); keyOn('onLKeyDown'); keyOn('onLKeyDown'); assert.deepStrictEqual(swiped, ['Picture 1', 'Picture 2', 'Picture 1']);
  thing('Picture 4').props.onPress(); assert.strictEqual(full(), '4'); keyOn('onRKeyDown'); assert.strictEqual(full(), '5'); keyOn('onRKeyDown'); assert.strictEqual(full(), '5'); keyOn('onLKeyDown'); assert.strictEqual(full(), '4'); keyOn('onBackKeyDown'); assert.match(shopText(), /^Store\nSuds & Sorcery/); keyOn('onBackKeyDown'); assert.match(shopText(), /Genre: All/);
  thing('Emulators').props.onPress(); thing('RetroArch').props.onPress(); assert.match(shopText(), /New in this version\nAchievements/); keyOn('onBackKeyDown'); keyOn('onBackKeyDown'); assert.strictEqual(states[0], null);
  // Installing: the bar goes on while the store is closed, and the page is right when it opens again.
  await shopOpen(); thing('GridClash').props.onPress(); for (const what of ['install', 'remove', 'stop']) for (const id of [clash, miner]) answers['POST ' + what + '?id=' + id] = {}; job('downloading', 62496748, 124993496); asked.length = 0; thing('Install').props.onPress(); await settle(); await settle();
  assert.match(shopText(), /33%[^]*\[Stop\]\nDownloading, 62 MB of 125 MB/); assert.strictEqual(bar1(), 33); assert(asked.includes('POST install?id=' + clash));
  keyOn('onBackKeyDown'); assert.match(shopText(), /33%/); thing('Lantern Miner').props.onPress(); asked.length = 0; thing('Install').props.onPress(); job('downloading', 1, 2, {waiting: [miner]}); await settle(); await settle(); assert(asked.includes('POST install?id=' + miner)); assert.match(shopText(), /33%, 1 more[^]*\[Cancel\]\nWaiting for GridClash\./);  // a second one waits
  asked.length = 0; thing('Cancel').props.onPress(); job('downloading', 1, 2); await settle(); await settle(); assert(asked.includes('POST stop?id=' + miner)); assert.match(shopText(), /\[Install\]/);
  thing('Installing GridClash').props.onPress(); asked.length = 0; thing('Stop').props.onPress(); await settle(); assert(asked.includes('POST stop?id=' + clash));
  job('unpacking', 5, 10); await half(); assert.strictEqual(bar1(), 80); keyOn('onBackKeyDown'); keyOn('onBackKeyDown'); keyOn('onBackKeyDown'); assert.strictEqual(states[0], null); asked.length = 0; await half(); assert.deepStrictEqual(asked, []);  // closed: it stops asking
  assert.match(await shopOpen(), /80%/); thing('GridClash').props.onPress(); job('adding'); await half(); assert.match(shopText(), /\[Installing\]\nAdding it/); asked.length = 0; thing('Installing').props.onPress(); assert.deepStrictEqual(asked, []);  // too late to stop now
  over(''); flags({[clash]: here}); await half(); await settle(); assert.match(shopText(), /\[Open\]\n\[Remove\]\nInstalled\. You can find it on the home screen, under Homebrew\./); assert(!(clash in moves)); sent.length = 0; thing('Open').props.onPress(); assert.deepStrictEqual([states[0], sent.join()], [null, 'open psgm:play?id=' + clash]);
  // Every way it can go wrong says so, and the button is there to try again.
  for (const [why, says] of [['network', /download was cut off/], ['changed', /isn't the one on our list/], ['broken', /damaged/], ['space', /isn't enough space/], ['exists', /already on this PS5/], ['helper', /Restart the PS5/]]) {
    flags({}); job('checking'); await shopOpen(); thing('GridClash').props.onPress(); over(why); await half(); assert.match(shopText(), says); assert.match(shopText(), /\[Install\]\nCouldn't install it\./);
  }
  job('checking'); await shopOpen(); thing('GridClash').props.onPress(); over('stopped'); await half(); assert.match(shopText(), /\[Install\]\nStopped\. Nothing was installed\./);
  await shopOpen(); thing('GridClash').props.onPress(); assert(!/Stopped/.test(shopText()));  // old news when it is opened again
  for (const [stuck, says] of [[true, /hasn't added it yet\. Restart/], [false, /should appear/]]) { job('adding'); await shopOpen(); thing('GridClash').props.onPress(); answers.scan = {scan_deferred: stuck}; over('no_tile'); await half(); await settle(); assert.match(shopText(), says); }
  // Installed before: Open, also with Square. A copy we didn't put there can't be removed here.
  flags({[miner]: {installed: true}}); job('idle'); await shopOpen(); thing('Lantern Miner').props.onFocus(); assert.match(shopText(), /28 MB\nInstalled\nSee more\nOpen/); sent.length = 0; keyOn('onSquareKeyDown'); assert.deepStrictEqual([states[0], sent.join()], [null, 'open psgm:play?id=' + miner]);
  await shopOpen(); thing('Lantern Miner').props.onPress(); assert.match(shopText(), /\[Open\]\nPlayers/);
  // Updating one: the old one can still be opened, and it says that it is kept when it goes wrong.
  flags({[clash]: old, [miner]: here}); await shopOpen(); thing('GridClash').props.onPress(); assert.match(shopText(), /\[Update\]\n\[Open\]\n\[Remove\]/); asked.length = 0; thing('Update').props.onPress(); job('unpacking', 1, 2, {kind: 'update'}); await settle(); await settle(); assert(asked.includes('POST install?id=' + clash)); assert.match(shopText(), /\[Stop\]\nUpdating/); assert(!/\[Remove\]|\[Open\]/.test(shopText()));
  job('adding', 0, 0, {kind: 'update'}); await half(); assert.match(shopText(), /\[Updating\]\nPutting the new version/); over('network', 'update'); await half(); assert.match(shopText(), /Couldn't update it, you still have the old version\. The download/);
  thing('Update').props.onPress(); job('checking', 0, 0, {kind: 'update'}); await settle(); await settle(); over('', 'update'); flags({[clash]: here, [miner]: here}); await half(); await settle(); assert.match(shopText(), /\[Open\]\n\[Remove\]\nUpdated to version 1\.2\.1\./);
  // Removing asks first. Keep it and Circle do nothing.
  asked.length = 0; thing('Remove').props.onPress(); assert.match(shopText(), /Remove GridClash\?\nThis frees up about 191 MB\. Everything in its folder[^]*\[Keep it\]\n\[Remove\]$/); thing('Keep it').props.onPress(); thing('Remove').props.onPress(); keyOn('onBackKeyDown'); assert.match(shopText(), /\[Open\]\n\[Remove\]/); assert.deepStrictEqual(asked, []);
  thing('Remove').props.onPress(); thing('Remove').props.onPress(); job('removing', 0, 0, {kind: 'remove'}); await settle(); await settle(); assert(asked.includes('POST remove?id=' + clash)); assert.match(shopText(), /Removing[^]*\[Removing\]\nRemoving it from the PS5/); asked.length = 0; thing('Removing').props.onPress(); assert.deepStrictEqual(asked, []);
  over('open', 'remove'); await half(); assert.match(shopText(), /Couldn't remove it\. It is open\. Close it/); thing('Remove').props.onPress(); thing('Remove').props.onPress(); job('removing', 0, 0, {kind: 'remove'}); await settle(); await settle(); over('', 'remove'); flags({[miner]: here}); await half(); await settle(); assert.match(shopText(), /\[Install\]\nRemoved\./);
  // My apps: updates first, all of them with one press, and a tile keeps its place when it is done.
  const mine = async more => { flags(more); job('idle'); await shopOpen(); keyOn('onLKeyDown'); return shopText().split('Tools\n')[1]; };
  assert.match(await mine({}), /No updates\n412\.0 GB free on the PS5\nApps from the store that are on this PS5/); assert.match(await mine({[clash]: here, [miner]: old}), /Update all \(1\)\n412\.0 GB free on the PS5\nLantern Miner\nUpdate available\nGridClash\nInstalled/);
  asked.length = 0; thing('Update all (1)').props.onPress(); job('downloading', 1, 2, {id: miner, kind: 'update'}); await settle(); await settle(); assert(asked.includes('POST install?id=' + miner)); assert.match(shopText(), /Updating\n412[^]*Lantern Miner\nUpdating\nGridClash/); over('', 'update', miner); flags({[clash]: here, [miner]: here}); await half(); await settle(); assert.match(shopText(), /Lantern Miner\nInstalled\nGridClash\nInstalled/);
  asked.length = 0; thing('No updates').props.onPress(); await settle(); assert(!asked.some(x => /^POST/.test(x)));
  // The question: first row, but not where you start. Yes is one press, No goes to the older version.
  const older = {version: '1.1.0'}, asks = async more => { flags({[clash]: {...here, older, back: true, ...more}}); const open = answers['GET open']; answers['GET open'] = () => ({...open(), ask: clash}); for (const what of ['works', 'fails', 'back']) answers['POST ' + what + '?id=' + clash] = {}; job('idle'); asked.length = 0; await shopOpen(); };
  await asks(); assert.match(shopText(), /Did GridClash work well\?\nYes\nNo\nNew and updated/); thing('Yes').props.onFocus(); assert.match(shopText(), /\nAnswer\nOpen\n/); thing('Yes').props.onPress(); await settle(); assert.deepStrictEqual(asked.filter(x => /POST/.test(x)), ['POST works?id=' + clash]); assert.match(shopText(), /Thank you!\nNew and updated/); assert(!/\nYes\nNo/.test(shopText()));
  keyOn('onRKeyDown'); keyOn('onLKeyDown'); assert.match(shopText(), /Thank you!/); keyOn('onBackKeyDown');
  await asks(); thing('No').props.onPress(); await settle(); assert.deepStrictEqual(asked.filter(x => /POST/.test(x)), ['POST fails?id=' + clash]); assert.match(shopText(), /Go back to version 1\.1\.0\?\n[^]*\[Keep it\]\n\[Go back\]\n\[Remove\]$/); thing('Keep it').props.onPress(); assert.match(shopText(), /Thank you!/);
  await asks({back: false}); thing('No').props.onPress(); assert.match(shopText(), /Keep GridClash\?\nThere is no older version[^]*\[Keep it\]\n\[Remove\]$/); asked.length = 0; thing('Remove').props.onPress(); assert.match(shopText(), /Remove GridClash\?/); thing('Keep it').props.onPress(); assert.match(shopText(), /\[Open\]\n\[Remove\]/); assert.deepStrictEqual(asked, []); keyOn('onBackKeyDown'); assert.match(shopText(), /New and updated/); keyOn('onBackKeyDown'); assert.strictEqual(states[0], null);
  await asks(); thing('GridClash').props.onPress(); assert.match(shopText(), /\[Open\]\n\[Older version\]\n\[Remove\]/); thing('Older version').props.onPress(); asked.length = 0; thing('Go back').props.onPress(); job('unpacking', 1, 2, {kind: 'back'}); await settle(); await settle(); assert(asked.includes('POST back?id=' + clash)); assert.match(shopText(), /\[Stop\]\nGoing back/);
  over('network', 'back'); await half(); assert.match(shopText(), /\[Older version\]\n\[Remove\]\nCouldn't go back, you still have the newer version\./);
  thing('Older version').props.onPress(); thing('Go back').props.onPress(); job('adding', 0, 0, {kind: 'back'}); await settle(); await settle(); over('', 'back'); flags({[clash]: {...here, older, gone_back: true}}); await half(); await settle(); assert.match(shopText(), /\[Open\]\n\[Remove\]\nYou have version 1\.1\.0 again\.\n[^]*Version\n1\.1\.0\n/); keyOn('onBackKeyDown'); keyOn('onBackKeyDown');
  await asks(); answers['GET open'] = (open => () => ({...open(), ask: 'PPSA00000'}))(answers['GET open']); await shopOpen(); assert(!/work well/.test(shopText())); keyOn('onBackKeyDown');  // an app that left the list
  // Something like what you have: never what is installed already, and gone when there is too little.
  flags({PPSA99361: here}); assert.match(await shopOpen(), /Because you have GoldenNote\n(?:(?!GoldenNote)[^])*Popular\n/); keyOn('onBackKeyDown'); flags({PPSA99015: here}); assert(!/Because/.test(await shopOpen())); keyOn('onBackKeyDown');
  // Search: every word, anywhere, names first.
  const type = text => { every(shopTree(), x => x.props.onChangeText)[0].props.onChangeText(text); return shopText().split('Store\n')[1]; };
  flags({}); await shopOpen(); thing('Search').props.onPress(); assert.match(shopText(), /^Store\n[^]*GridClash/); assert.match(type('GRID'), /^GridClash\nPlayers: 1 to 8$/); assert.match(type('music cd'), /^CD Player\n/); assert.match(type('radio'), /^ProsperoRadio\n/); assert.match(type('zzz'), /^Nothing found/); type('  grid  '); thing('GridClash').props.onPress(); keyOn('onBackKeyDown'); assert.strictEqual(every(shopTree(), x => x.props.onChangeText)[0].props.defaultValue, '  grid  '); keyOn('onBackKeyDown'); assert.match(shopText(), /New and updated/); keyOn('onBackKeyDown');
  // An app that isn't from the store gets its updates from a GitHub page someone chooses. GitHub's answers are cut from real ones.
  {
    const leave = () => { for (let i = 0; i < 9 && states[0] !== null; ++i) keyOn('onBackKeyDown'); assert.strictEqual(states[0], null); }; leave(); flags({[clash]: here}); job('idle'); const api = 'https://api.github.com/', sum = 'a'.repeat(64), file = (name, more) => ({name, size: 27e6, digest: 'sha256:' + sum, browser_download_url: 'https://github.com/Some-One/Home5/releases/download/v2.0/' + name, ...more});
    const fine = answers['GET open'], mineApp = {id: 'PPSA90210', name: 'Prospero Themes', version: '01.000.048', icon: 'file:///x.png', art: '', page: '', pick: '', checked: 0, news: '', size: 0, installed: true, ours: true, update: false, back: false, gone_back: false, older: null};
    let others = [mineApp, {...mineApp, id: 'PPSA11453', name: 'BlackBox'}, {...mineApp, id: 'PPSA01234', name: 'A copied game'}]; answers['GET open'] = answers['GET apps'] = () => ({...fine(), others: structuredClone(others)});
    const find = q => 'search/repositories?per_page=6&q=' + encodeURIComponent(q + ' ps5'), posts = () => asked.filter(x => /^POST/.test(x)), page5 = async () => { await settle(); await settle(); return shopText(); };
    await shopOpen(); thing('My apps').props.onPress(); assert.match(shopText(), /No updates\n[^]*GridClash\nInstalled\nBlackBox\nNot from this store\nProspero Themes\nNot from this store$/);
    // One we don't offer ourselves is treated like any other.
    asked.length = 0; thing('BlackBox').props.onPress(); assert.match(shopText(), /BlackBox\nNot from this store\n\[Open\]\n\[Get updates from GitHub\]\nVersion\n01\.000\.048$/); thing('Get updates from GitHub').props.onPress(); await page5(); assert.deepStrictEqual(asked, [api + find('BlackBox')]); keyOn('onBackKeyDown'); keyOn('onBackKeyDown');
    // GitHub can't be reached, says no, or knows nothing.
    thing('Prospero Themes').props.onPress();
    for (const [says, text] of [[null, /Couldn't reach GitHub/], [{http: 403}, /Try again in an hour/], [{items: []}, /Nothing found/]]) { answers[api + find('Prospero Themes')] = says; thing('Get updates from GitHub').props.onPress(); assert.match(shopText(), /Looking on GitHub/); assert.match(await page5(), text); keyOn('onBackKeyDown'); }
    answers[api + find('Prospero Themes')] = {items: [{full_name: 'Some-One/Home5', description: 'Themes'}, {full_name: 'x/y', description: null}]}; thing('Get updates from GitHub').props.onPress(); assert.match(await page5(), /Choose the page[^\n]*\nSome-One\/Home5\nThemes\nx\/y\n $/);
    // Typing an address in any form offers that page. Half an address doesn't.
    const field = () => every(shopTree(), x => x.props.onChangeText)[0]; for (const [text, name] of [['a/b', 'a/b'], ['https://github.com/a/b-c.d/releases', 'a/b-c.d'], ['github.com/a', 'Some-One/Home5'], [' a/b.git ', 'a/b']]) { field().props.onChangeText(text); assert(shopText().includes('\n' + name + '\n'), text); } field().props.onChangeText('');
    // Pages with nothing for us, that are gone, and with several files.
    const at = name => api + 'repos/' + name + '/releases?per_page=10'; answers[at('x/y')] = {http: 404}; thing('x/y').props.onPress(); assert.match(shopText(), /Looking at x\/y/); assert.match(await page5(), /no such page/); thing('Back').props.onPress();
    answers[at('x/y')] = [{tag_name: 'v1', body: '', assets: [file('a.pkg'), file('b.zip', {digest: null}), file('c.zip', {size: 0})]}]; thing('x/y').props.onPress(); assert.match(await page5(), /has no \.zip for the PS5/); keyOn('onBackKeyDown');
    answers[at('Some-One/Home5')] = [{tag_name: 'v3-beta', prerelease: true, assets: [file('Themes-PS5-v3.zip')]}, {tag_name: 'v2.0', body: '# New\r\n\r\n* **Faster** [menu](https://x)\n<b>Bold</b>', assets: [file('Themes-src-2.0.zip'), file('Themes-PS5-v2.0.zip'), file('Themes-PS5-lite-v2.0.zip'), file('notes.txt')]}, {tag_name: 'v1.9', assets: [file('Themes-PS5-v1.9.zip', {digest: 'sha256:' + 'b'.repeat(64)}), file('Themes-PS5-lite-v1.9.zip')]}];
    thing('Some-One/Home5').props.onPress(); assert.match(await page5(), /Which file is for the PS5\?\n[^\n]*\nThemes-PS5-v2\.0\.zip\n27 MB\nThemes-PS5-lite-v2\.0\.zip\n27 MB$/); thing('Themes-PS5-v2.0.zip').props.onPress(); assert.match(shopText(), /Get updates from Some-One\/Home5\?\nBetterPS5 hasn't checked this app\. Only add a page you trust\.\nNewest version: v2\.0, 27 MB\.\n\[Cancel\]\n\[Add this page\]$/);
    // The helper gets the file, its checksum and the version before it. Then the app has an update.
    asked.length = 0; answers['POST page?id=PPSA90210'] = {ok: false, why: 'full'}; thing('Add this page').props.onPress(); assert.match(await page5(), /couldn't save that/); thing('Back').props.onPress(); others[0] = {...mineApp, page: 'Some-One/Home5', pick: 'Themes-PS#-v#.#.zip', checked: Date.now() / 1000, version: 'v2.0', size: 27e6, news: 'Faster menu', update: true}; answers['POST page?id=PPSA90210'] = {ok: true, why: ''}; asked.length = 0; thing('Add this page').props.onPress(); assert.match(await page5(), /^Store\nProspero Themes\nUpdates come from github\.com\/Some-One\/Home5\n\[Update\]\n\[Open\]\n\[GitHub page\]\nSize\n27 MB\nVersion\nv2\.0\nNew in this version\nFaster menu$/);
    const kept = JSON.parse(posts()[0].slice('POST page?id=PPSA90210 '.length)); assert.deepStrictEqual([kept.page, kept.pick, kept.newest.tag, kept.newest.sha256, kept.newest.news, kept.older.tag, kept.older.url.slice(-19)], ['Some-One/Home5', 'Themes-PS#-v#.#.zip', 'v2.0', sum, 'New\n- Faster menu\nBold', 'v1.9', 'Themes-PS5-v1.9.zip']); assert.strictEqual(posts().length, 1);
    // The download is another app: nothing happens until they say so.
    answers['POST install?id=PPSA90210'] = {}; over('other', 'update', 'PPSA90210'); answers['GET status'].ended.PPSA90210.other = 'PPSA90211'; thing('Update').props.onPress(); await settle(); assert.match(await page5(), /\[Continue\]\n\[Open\]\n\[GitHub page\]\nThe new version has another app ID\. Nothing is changed yet\./); thing('Continue').props.onPress(); assert.match(shopText(), /Install it as a separate app\?\nThis download has another app ID, PPSA90211[^\n]*saves and settings stay with the old one[^\n]*\n\[Not now\]\n\[Install\]$/); thing('Not now').props.onPress();
    keyOn('onBackKeyDown'); assert.match(shopText(), /No updates[^]*Prospero Themes\nNeeds your answer/); thing('Prospero Themes').props.onPress(); thing('Continue').props.onPress(); others.push({...others[0], id: 'PPSA90211', name: 'PPSA90211', installed: false, update: false}); answers['POST accept?id=PPSA90210'] = {ok: true, why: ''}; answers['GET status'] = {...answers['GET status'], step: 'downloading', id: 'PPSA90211', kind: 'install', done: 1e6, total: 27e6}; asked.length = 0; thing('Install').props.onPress(); await settle(); assert.match(await page5(), /^Store\n[^]*PPSA90211\nUpdates come from[^]*\[Stop\]\nDownloading/); assert.deepStrictEqual(posts(), ['POST accept?id=PPSA90210']); others.pop(); leave();
    // It is an app of our store: then it comes from there.
    answers['GET status'] = {...answers['GET status'], step: 'idle', id: '', ended: {}}; await shopOpen(); thing('My apps').props.onPress(); thing('Prospero Themes').props.onPress(); over('other', 'update', 'PPSA90210'); answers['GET status'].ended.PPSA90210.other = clash; thing('Update').props.onPress(); await settle(); await page5(); thing('Continue').props.onPress(); assert.match(shopText(), /GridClash is in our store/); thing('See it in the store').props.onPress(); assert.match(shopText(), /^Store\nGridClash/); leave();
    // Once a day it looks by itself, also after the file's name changed its number. A page that can't be read leaves everything as it was, one without a file says so.
    const day = async (list, checked = 5) => { job('idle'); others[0] = {...others[0], update: false, checked}; answers[at('Some-One/Home5')] = list; asked.length = 0; await shopOpen(); await settle(); thing('My apps').props.onPress(); thing('Prospero Themes').props.onPress(); const text = await page5(); leave(); return [posts().length, /can't tell which file/.test(text)]; }, v3 = [{tag_name: 'v3', assets: [file('Themes-PS5-lite-v3.0.zip'), file('Themes-PS5-v3.0.zip')]}];
    assert.deepStrictEqual(await day(v3), [1, false]); assert.match(posts()[0], /"url":"[^"]*Themes-PS5-v3\.0\.zip"/); assert.deepStrictEqual(await day(v3, Date.now() / 1000 - 3600), [0, false]); assert.deepStrictEqual(await day(null), [0, false]); assert.deepStrictEqual(await day({http: 403}), [0, false]); assert.deepStrictEqual(await day({http: 404}), [0, true]); assert.deepStrictEqual(await day([]), [0, true]); assert.deepStrictEqual(await day([{tag_name: 'v4', assets: [file('a-ps5.zip'), file('b-ps5.zip')]}]), [0, true]);
    // Stopping, or another page.
    await shopOpen(); thing('My apps').props.onPress(); thing('Prospero Themes').props.onPress(); thing('GitHub page').props.onPress(); assert.match(shopText(), /They come from github\.com\/Some-One\/Home5\.[^\n]*\n\[Keep it\]\n\[Choose another page\]\n\[Stop updates\]$/); others[0] = mineApp; answers['POST nopage?id=PPSA90210'] = {ok: true, why: ''}; thing('Stop updates').props.onPress(); assert.match(await page5(), /Not from this store\n\[Open\]\n\[Get updates from GitHub\]/); leave();
    // A list without the new part, from an older helper.
    answers['GET open'] = fine; answers['GET apps'] = fine; assert.match(await shopOpen(), /^Discover/); thing('GridClash', true).props.onPress();
  }

  // The helper goes away in the middle.
  job('downloading', 1, 2); await shopOpen(); delete answers['GET status']; timers.filter(x => x[1] === 500).forEach(x => x[0]()); for (let i = 0; i < 12; i++) { await settle(); const next = timers.filter(x => x[1] === 1000); timers.length = 0; next.forEach(x => x[0]()); } await settle(); assert.match(shopText(), /store isn't running/); thing('Close').props.onPress();
  timers.length = 0; gear.onPress();

  // An app on a drive that isn't connected: our message instead of Sony's error. A real game is never held up.
  installed = row(['PPSA99058 Some Homebrew', 'PPSA01111 Some Game', 'NPXS40071 Game Library']); installed.forEach(x => { x.icon0PathWithTs = (x.titleId === 'PPSA99058' ? '/user/app/PPSA99058/sce_sys' : '/user/appmeta/' + x.titleId) + '/icon0.png?ts=1'; }); await all();
  const start1 = async id => { sent.length = asked.length = 0; r(1).NativeModules.VshNMApplicationLinkingPSModule.OpenURL('psgm:play?id=' + id); await settle(); await settle(); return sent.concat(asked).join(); };
  answers['games/info'] = {http: 404, status: 2}; assert.strictEqual(await start1('PPSA01111'), 'start psgm:play?id=PPSA01111'); assert.strictEqual(await start1('PPSA99058'), 'games/info {"title_id":"PPSA99058"}'); assert.strictEqual(states[0], 'missing'); assert.match(text(), /Some Homebrew[^]*connect it/);
  sent.length = 0; lineOf('Open anyway').props.onPress(); assert.deepStrictEqual([states[0], sent.join()], [null, 'open psgm:play?id=PPSA99058']); assert.strictEqual(await start1('PPSA99058'), 'start psgm:play?id=PPSA99058');
  answers['games/info'] = {status: 0}; assert.match(await start1('PPSA99058'), /^start /); delete answers['games/info']; assert.match(await start1('PPSA99058'), /^start /);  // it is there, or there is no installer to ask
  states[0] = 'missing'; assert(!lineOf('Use the BetterPS5 store')); moves.shop = 'PPSA99058'; lineOf('Use the BetterPS5 store').props.onPress(); assert.deepStrictEqual([states[0], 'shop' in moves], ['store', false]); await settle();
  states[0] = null; say({missing: 'PPSA99058'}); assert.strictEqual(states[0], 'missing'); states[0] = null; sent.length = 0; say({missing: 'PPSA01111'}); assert.deepStrictEqual([states[0], sent.join()], [null, 'open psgm:play?id=PPSA01111']);  // Play on the game page
  installed = all4;
  // Circle on a page: back to the tile you were on. In Games Sony does it.
  const circle = () => links0[0]({url: 'pshomeui:navigateToHome?lastFocusTitleId=NPXS40002&bootCondition=unknown'}), hit = []; for (const id of ['PPSA01111', 'NPXS40139']) { const l = jsx1('Layer', {testID: 'tile-item-focus-layer', focusCustomSettings: {}, children: [spot(id)]}); l.props.ref({focus: () => hit.push(id)}); l.props.onHighlight(); }
  tab('game', true); circle(); assert.deepStrictEqual(hit, []); tab('media', true); circle(); links0[0]({url: 'pshomeui:navigateToHome?lastFocusTitleId=PPSA01111'}); assert.deepStrictEqual(hit, ['NPXS40139']);
  // A question the library asked for: after it the controller has nothing selected, so the library's tile is. Not when it came from a tile's own Options.
  { const closed = () => { hit.length = timers.length = 0; links0[0]({url: 'pshomeui:navigateToHome?bootCondition=psButton'}); draw(); timers.filter(x => x[1] === 80).forEach(x => x[0]()); return hit.join(); };
    say({bin: 'PPSA01111'}); draw(); assert.strictEqual(states[0], 'pruneSure'); assert.strictEqual(closed(), 'NPXS40139'); press('betterps5:delete?PPSA01111'); draw(); assert.strictEqual(closed(), ''); draw(); }

  // The home button closes our pages. Nothing else that sends the PS5 home does.
  for (const [link, left] of [['lastFocusTitleId=PPSA01111', 'store'], ['bootCondition=psButton', null], ['lastFocusTitleId=NPXS40002&bootCondition=psButton', null]]) { states[0] = null; storeB.onPress(); draw(); links0[0]({url: 'pshomeui:navigateToHome?' + link}); assert.strictEqual(states[0], left, link); } draw();
  let now = {isHubFocused: false, isStandaloneMode: false}; 
  const undos = [], sonys = () => {}, hub = start('page', {0: (m, e, r) => { r(2); r(3); r(4); }, 1: rn,
    2: (m, e, r) => { e.default = r(1).StyleSheet.create({coverContainer: {marginBottom: 64}, highlightSection: {}}); },
    3: (m, e) => { e.Fragment = 'F'; e.jsx = e.jsxs = (type, props) => ({type, props}); },
    4: (m, e) => { Object.assign(e, {findSelectedExperienceId: sonys, createElement: (type, props, ...children) => ({type, props: {...props, children: children.length > 1 ? children : children[0]}}), useContext: () => now, useState: v => [v, () => {}], useEffect: (f, on) => { const undo = f(); if (undo && on) undos.push(undo); }}); }}).req;
  assert.strictEqual(hub(4).findSelectedExperienceId, sonys);  // what is for the home screen stays out of the other apps
  const sheet = hub(2).default, jsx = hub(3).jsx;
  assert.strictEqual(jsx('View', {style: sheet.coverContainer}).type, 'View');  // before the page is known, nothing changes
  jsx({_context: 'page'}, {value: now}); assert.strictEqual(jsx('View', {style: sheet.highlightSection}).type, 'View');
  const lift = isStandaloneMode => { now = {isStandaloneMode}; const c = jsx('View', {style: sheet.coverContainer}), out = c.type(c.props); assert.strictEqual(jsx('View', {style: out.props.children.props.style}).type, 'View'); return out.props.style; };
  assert.deepStrictEqual([lift(false).transform[0].translateY, lift(true)], [-283, null]);
  const shown = (name, isStandaloneMode) => { now = {isStandaloneMode}; const c = jsx('Item', {name, onHighlight() {}}); return !!(typeof c.type === 'function' ? c.type(c.props) : c); };
  assert.deepStrictEqual([shown('item0', false), shown('item1', false), shown('item2', false), shown('item2', true)], [true, true, false, true]);
  now = {isStandaloneMode: false}; const first = jsx('Item', {name: 'item1', onHighlight() {}}); assert.strictEqual(first.type(first.props).props.style.opacity, 0);
  // The trophies card goes from its row to the right of Play, only when the game has one. A game opened from a library stays as Sony made it.
  const from = isStandaloneMode => jsx({_context: 'page'}, {value: now = {isHubFocused: false, isStandaloneMode, queryParams: {titleId: 'PPSA01111'}}});
  const tile = (shouldShow, isDataLoading) => { const c = jsx('Tile', {testID: 'wrapper-trophy-tile', shouldShow, isDataLoading}); return typeof c.type === 'function' ? c.type(c.props) : c; };
  const poster = () => jsx('Layer', {name: 'posterFocusLayer', children: ['left', 'time']}).props.children, beside = () => { const side = poster()[1], out = side.type(side.props); return JSON.stringify(out); };
  from(false); assert.strictEqual(jsx('RCTLayer', {name: 'posterFocusLayer', children: poster()}).props.children[1].type, poster()[1].type);  // drawn in two passes, wrapped once
  assert(!/wrapper-trophy/.test(beside())); assert.strictEqual(tile(true, false), null); assert.match(beside(), /wrapper-trophy/); tile(true, true); assert(!/wrapper-trophy/.test(beside())); tile(false, false); assert(!/wrapper-trophy/.test(beside()));
  assert.strictEqual(jsx('Tile', {testID: 'wrapper-friends-tile', shouldShow: true}).props.shouldShow, false);
  const edge = () => jsx('View', {style: 'own', postEffect: {type: 'edgeFade'}}).props; assert(!edge().postEffect); assert.strictEqual(edge().style[1].overflow, 'visible');
  from(true); assert.strictEqual(tile(true, false).type, 'Tile'); assert.strictEqual(poster()[1], 'time'); assert(edge().postEffect);
  const button = (testID, props, isStandaloneMode) => { jsx({_context: 'page'}, {value: {isHubFocused: true, isStandaloneMode}}); sent.length = 0; return jsx('Button', {testID, ...props}).props; };
  button('overflow-button', {onPress: () => sent.push('own')}, false).onPress(); button('hubsdk-content-view', {}, false).onRKeyDown({keyEventType: 'Up'}); assert.deepStrictEqual(sent, []);
  button('overflow-button', {onPress: () => sent.push('own')}, false).onPress(); assert.deepStrictEqual(sent, ['betterps5-home {"options":true}']);
  button('overflow-button', {onPress: () => sent.push('own')}, true).onPress(); assert.deepStrictEqual(sent, ['own']);
  button('hubsdk-content-view', {}, false).onRKeyDown({keyEventType: 'Down'}); assert.deepStrictEqual(sent, ['betterps5-home {"step":"r"}']);
  assert(!('onRKeyDown' in button('hubsdk-content-view', {}, true)));

  const film = start('media', {0: (m, e, r) => { r(1); r(2); }, 1: rn, 2: (m, e) => { e.Fragment = 'F'; e.jsx = e.jsxs = (type, props) => ({type, props}); }}).req(2).jsx;  // only the buttons there
  sent.length = 0; film('View', {testID: 'hubsdk-content-view'}).props.onLKeyDown({keyEventType: 'Down'}); assert.deepStrictEqual(sent, ['betterps5-home {"step":"l"}']); assert.strictEqual(film('Item', {name: 'item0', onHighlight() {}}).type, 'Item');

  // #3: the library keeps its list while its tile is selected, so the engine loads it again. After a move inside it only once you are back on a tile.
  { const fresh = () => home.logs.splice(0).filter(x => x === '[nexHEN] BetterPS5 library').length; fresh();
    openSide('Home Screen', 'System Tools'); lineOf('Show system tools').props.onPress(); assert.strictEqual(fresh(), 1); lineOf('Show system tools').props.onPress(); assert.strictEqual(fresh(), 1); delete moves.tools; tiles(); assert.strictEqual(fresh(), 0);
    openSide('Home Screen', 'Background'); lineOf('Pink').props.onPress(); lineOf('Cyan').props.onPress(); assert.strictEqual(fresh(), 0);  // only a colour
    say({move: ['PPSA99361', 'games']}); assert.strictEqual(fresh(), 0); tiles(); tiles(); assert.strictEqual(fresh(), 1); say({move: ['PPSA99361', 'auto']}); tiles(); states[0] = null; draw(); }

  // ...and after an app came or went, so a library isn't empty when you come back from the store
  { const before = installed, fresh = () => home.logs.splice(0).filter(x => x === '[nexHEN] BetterPS5 library').length; await ask('game'); tiles(); fresh(); await ask('game'); tiles(); assert.strictEqual(fresh(), 0);
    installed = [...installed].reverse(); await ask('game'); tiles(); assert.strictEqual(fresh(), 0);  // only another order
    installed = installed.concat(row(['PPSA99777 New Emulator'])); await ask('game'); assert.strictEqual(fresh(), 0); tiles(); assert.strictEqual(fresh(), 1); installed = before; await ask('game'); tiles(); assert.strictEqual(fresh(), 1); }
  // #1: an empty library sends you to our store, to its own tab. After that page the library's tile is selected, as after Delete.
  { Object.assign(answers, {'GET open': () => structuredClone({...list, free: 1e9})}); job('idle'); say({shop: 'emulators'}); assert.strictEqual(states[0], 'store'); await settle(); await settle(); const bold = every(shopTree(), x => x.props.style && /bold/.test(JSON.stringify(x.props.style)) && ['Discover', 'Emulators'].includes([].concat(x.props.kids).join())); assert.deepStrictEqual(bold.map(x => [].concat(x.props.kids).join()), ['Emulators']); delete answers['GET open']; delete answers['GET status']; states[0] = null; draw(); }

  // The Game Library's menu
  let shelfBroken = false, cancelled = false, shelfNow; const shelf = start('library', {0: (m, e, r) => { r(2); r(3); r(4); r(5); }, 1: rn, 2: () => {},
    5: (m, e) => { const all = row(['PPSA11453 BlackBox', 'PLDM00001 Payload Manager', 'FAKE10101 ShadowMount+', 'PPSA98000 My N64 Emulator', 'PPSA01111 Some Game', 'PPSA05688 Spotify', 'PPSA99361 GoldenNote', 'PPSA94002 Some Homebrew']), asked = {}; let made = 0;
      const got = c => { const w = asked[c]; if (shelfBroken && !w.filterTypeDispLocationSpace) throw 'broken'; if (cancelled && !w.contentLimit) throw 'cancelled'; return w.filterTypeDispLocationSpace === 'media' ? all.slice(5, 6) : w.filterTypeDispLocationSpace ? all.slice(0, 5) : all; };
      e.AppBrowseItemAccessor = {createAdapter: () => ({ctxId: 'c' + ++made}), deleteAdapter: async () => {}, setSearchCondition: async (c, w) => { assert(!/^betterps5/.test(w.filterTypeDispLocationSpace)); asked[c] = w; }, getTotalCount: async c => ({totalCount: got(c).length}), getItems: async c => ({items: got(c)})}; },
    3: (m, e, r) => { r(1); e.Fragment = 'F'; e.jsx = e.jsxs = (type, props) => ({type, props}); }, 4: (m, e) => { Object.assign(e, {createElement: (type, {key, ...props}) => ({type, key, props}), useContext: () => shelfNow}); }}, {PPSA99361: 'hidden'});
  const lines = (titleId, on) => { if (on) shelf.req(3).jsx('Tile', {testID: 'Tile', name: on, onFocus() {}}).props.onFocus(); return shelf.req(3).jsx('Menu', {titleId, open: true, contextItems: ['APPLICATION_DELETE', 'CHECK_PATCH', 'APPLICATION_INFORMATION'].map((k, i) => ({type: 'Item', key: 'MENU_ID_' + k + '-' + i, props: {label: k, onPress() {}}}))}).props.contextItems; };
  const read1 = titleId => lines(titleId).map(x => x.props.label).join();
  assert.strictEqual(read1('PPSA01111_00'), 'APPLICATION_INFORMATION,Move to Homebrew,Move to Media,Move to Emulators,Hide from Home,APPLICATION_DELETE');
  assert.strictEqual(read1('PPSA99361_00'), 'APPLICATION_INFORMATION,Show in Games,Show in Homebrew,Show in Media,Show in Emulators,APPLICATION_DELETE');
  assert.strictEqual(read1('NPXS40071'), 'APPLICATION_INFORMATION,APPLICATION_DELETE');
  // The library's own list tells the names, which settles IDs two apps share, and leaves out the tools
  const shelfDb = shelf.req(5).AppBrowseItemAccessor, openShelf = async space => { shelf.req(3).jsx('Hub', {value: {queryParams: {space}}}); const c = shelfDb.createAdapter().ctxId; await shelfDb.setSearchCondition(c, {userId: 1, filterTypeDispLocationLibrary: 'display', filterTypeDispLocationSpace: space === 'media' ? space : 'game'}, null); return c; },
    onShelf = async (space, ...part) => { const c = typeof space === 'string' && space[0] !== 'c' ? await openShelf(space) : space; return [(await shelfDb.getTotalCount(c)).totalCount, (await shelfDb.getItems(c, ['titleId', 'titleName'], ...part)).items.map(x => x.titleId).join()]; };
  assert.deepStrictEqual(await onShelf('game'), [2, 'PPSA01111,PPSA94002']); assert.deepStrictEqual(await onShelf('game', 1, 1), [2, 'PPSA94002']); assert.deepStrictEqual(await onShelf('media'), [1, 'PPSA05688']);
  assert.deepStrictEqual(await onShelf('betterps5_homebrew'), [2, 'PPSA11453,PPSA99361']);  // GoldenNote is hidden, and still in the library of its tab
  const earlier = await openShelf('betterps5_emulators'); await openShelf('game'); assert.deepStrictEqual(await onShelf(earlier), [1, 'PPSA98000']);  // two libraries open at once
  ears.at(-1)({target: 'betterps5-library', name: 'do', data: {move: ['tools', 'on']}}); assert.strictEqual((await onShelf('betterps5_homebrew'))[0], 4); ears.at(-1)({target: 'betterps5-library', name: 'do', data: {move: ['tools', 'off']}});
  assert(!read1('PPSA11453_00').includes('Homebrew') && read1('PPSA11453_00').includes('Move to Games')); assert(!read1('PPSA98000_00').includes('Emulators'));
  shelfBroken = true; assert.deepStrictEqual((await onShelf('game'))[0], 5); shelfBroken = false;  // Sony's own answer when ours fails
  // #3: after a move in an open library its sort changes and goes right back, so the PS5 asks for the list again. Only that library, and the sort you chose stays.
  { const picked = [], page = (space, at, name = 'installed_grid') => { shelfNow = {queryParams: {space}}; shelf.req(3).jsx('Grid', {name, sortFilter: {selectedSort: at && {label: 'Name', value: {fieldName: 'sort.alpha', direction: 'sort.' + at}}, onSortChange: to => { assert.strictEqual(to.value.fieldName, 'sort.alpha'); picked.push(space + ' ' + at + ' ' + to.value.direction); page(space, to.value.direction.slice(5), name); }}}); };
    const go = (space, label) => { shelfNow = {queryParams: {space}}; timers.length = 0; lines('PPSA01111_00').find(x => x.props.label === label).props.onPress(); assert.strictEqual(picked.length, 0); timers.splice(0).forEach(x => x[0]()); return picked.splice(0).join(); };
    shelf.req(3).jsx({_context: 'shelf'}, {value: {queryParams: {space: 'game'}}}); page('betterps5_emulators', 'desc'); page('media', 'asc', 'installed_media_grid'); page('game', 'asc'); page('game', 'desc', 'collection_grid');
    assert.strictEqual(go('game', 'Move to Media'), 'game asc sort.desc,game desc sort.asc'); assert.strictEqual(go('betterps5_emulators', 'Move to Games'), 'betterps5_emulators desc sort.asc,betterps5_emulators asc sort.desc'); assert.strictEqual(go('media', 'Move to Homebrew'), 'media asc sort.desc,media desc sort.asc');
    assert.strictEqual(go('betterps5_homebrew', 'Move to Media'), ''); page('game'); assert.strictEqual(go('game', 'Move to Games'), '');  // not drawn yet, or no sort: gone once you leave
    ears.at(-1)({target: 'betterps5-library', name: 'do', data: {move: ['PPSA01111', 'auto']}}); shelfNow = undefined; }
  // The sort menu isn't an app's menu, although a tile was selected before it
  { lines(undefined, 'PPSA01111_00'); const own = ['sort.alpha-sort.asc', 'sort.alpha-sort.desc'].map(key => ({type: 'Item', key, props: {label: key, onPress() {}}})); assert.strictEqual(shelf.req(3).jsx('Menu', {open: true, contextItems: [null, ...own]}).props.contextItems.length, 3); }
  // #1: an empty library talks about its own tab and our store, and ours have only the apps of their tab. Your Collection is every app of the account.
  { const words = space => { const on = {queryParams: {space}}; shelfNow = on; shelf.req(3).jsx({_context: 'shelf'}, {value: on}); const own = {headerText: 'No Apps Installed', mainText: 'games', buttonLabel: 'Go to PS Store', onPressMainButton() { throw 'PS Store'; }, locationSceneName: 'games:installed empty'}; const x = shelf.req(3).jsx('Grid', {noItemsEmptyOptions: own}).props.noItemsEmptyOptions; assert.strictEqual(own.buttonLabel, 'Go to PS Store'); sent.length = 0; x.onPressMainButton(); return [x.headerText, x.buttonLabel, x.locationSceneName, sent.join()]; };
    assert.deepStrictEqual(words('betterps5_emulators'), ['No Emulators Installed', 'Open the Store', 'games:installed empty', 'betterps5-home {"shop":"emulators"}']); assert.deepStrictEqual([words('betterps5_homebrew')[0], words('betterps5_homebrew')[3]], ['No Homebrew Installed', 'betterps5-home {"shop":"tools"}']); assert.deepStrictEqual([words('game')[0], words('game')[3]], ['No Games Installed', 'betterps5-home {"shop":"games"}']); assert.strictEqual(words(undefined)[0], 'No Games Installed');
    const nav = (space, more) => { shelfNow = {queryParams: {space}}; return shelf.req(3).jsx('Nav', {navType: 'horizontal', defaultTab: 'installed', children: [false, {type: 'Tab', props: {name: 'installed'}}, {type: 'Tab', props: {name: 'yourCollection'}}], ...more}).props.children.filter(Boolean).map(x => x.props.name).join(); };
    assert.deepStrictEqual([nav('betterps5_emulators'), nav('betterps5_homebrew'), nav('game'), nav('media')], ['installed', 'installed', 'installed,yourCollection', 'installed,yourCollection']); assert.strictEqual(nav('betterps5_emulators', {defaultTab: 'yourCollection'}), 'installed,yourCollection');  // never without a tab
    shelfNow = undefined; }
  // #2: the PS5 cancels a question when you move on. That is no failure of ours, so the log doesn't say so, and Sony's library hears it as always.
  assert(shelf.logs.some(x => /library failed/.test(x)) && shelf.logs.some(x => /library count failed/.test(x))); shelf.logs.length = 0; cancelled = true; { const c = await openShelf('game'), no = e => e === 'cancelled'; await assert.rejects(shelfDb.getTotalCount(c), no); await assert.rejects(shelfDb.getItems(c, ['titleId']), no); } cancelled = false; await settle(); assert(!shelf.logs.some(x => /failed/.test(x)), shelf.logs.join());
  // The App Library's menu doesn't say its app: the tile you are on is the one, and Media is where it is
  const read2 = on => lines(undefined, on).map(x => x.props.label).join();
  assert.strictEqual(read2('PPSA01942'), 'APPLICATION_INFORMATION,Move to Games,Move to Homebrew,Move to Emulators,Hide from Home,APPLICATION_DELETE');
  sent.length = 0; lines(undefined, 'PPSA01942')[1].props.onPress(); assert.deepStrictEqual(sent, ['betterps5-home {"move":["PPSA01942","games"]}']);
  sent.length = 0; lines('PPSA99361_00').pop().props.onPress(); assert.deepStrictEqual(sent, ['betterps5-home {"bin":"PPSA99361"}']); sent.length = 0; lines('PPSA01111_00').pop().props.onPress(); lines(undefined, 'PPSA01942').pop().props.onPress(); assert.deepStrictEqual(sent, []);  // Delete
  sent.length = 0; lines('PPSA99361_00')[1].props.onPress(); assert.deepStrictEqual(sent, ['betterps5-home {"move":["PPSA99361","games"]}']); assert(shelf.logs.includes('[nexHEN] BetterPS5 move PPSA99361 games'));
  // Sony's own Settings: only the background, later, and only while the app is in front
  { let hears; const lights = [], state = {currentState: 'background', addEventListener: (n, f) => { hears = f; }}, before = timers.length;
    start('settings', {0: (m, e, r) => { r(1); }, 1: m => { m.exports = {AppRegistry: {}, AppState: state, SceneControl: {setBackground: x => lights.push(x.uri)}}; }});
    assert.strictEqual(lights.length, 0); const run = () => timers.splice(before).forEach(t => t[0]()); run(); assert.strictEqual(lights.length, 0); state.currentState = 'active'; hears('active'); run(); assert.match(lights.join(), /^[^,]*light-cyan\.png$/); }
  console.log('look.js ok');
})().catch(e => { console.error(e); process.exit(1); });
