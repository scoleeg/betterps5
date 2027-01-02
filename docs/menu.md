# How the PS5 home menu works, and what we tried

Read this before changing or redesigning the menu. It records how Sony's menu behaves, how BetterPS5 changes it, and what failed, so nothing has to be found out twice.

- Everything here was seen on firmware 14.42 between 2026-12-29 and 2027-01-01, unless a line says **(from code)** or **(guess)**.
- Names and numbers are Sony's and can differ on other firmware.
- **Add to it whenever something new is learned, also when it fails.**

## 1. The parts

Sony's menu is one process, `SceShellUI`, running several React Native apps. Each has its own JavaScript world: variables and focus names of one don't exist in another.

| App | ID | What it is | Our name (`__betterps5App`) |
|---|---|---|---|
| Home | NPXS40002 | Tabs, tiles, top bar, Options menu of a tile | `home` |
| Game page | NPXS40033 | Logo, description, Play, "...", cards. Starts only when you land on a game | `page` |
| Media page | NPXS40016 | Title and Start of media apps, and of homebrew that is a media app | `media` |
| Library | NPXS40071 | Both the Game Library and the App Library | `library` |

Page addresses (`hubUrl`): `pshome:gamehub?titleId=`, `psmediahub:main?titleId=`, `psmediagalleryhub:main`, `pslibraryhub:main`.

**Tiles that are Sony's:** NPXS40047 PlayStation Store, NPXS40056 All Apps (only asks for a sign-in), NPXS40075 Media Gallery, NPXS40071 Game Library, NPXS40139 App Library. We hide 40037, 40047, 40053, 40056, 40063 and 40305; only 40047 and 40056 were on the console we test with.

### How our code gets in
1. nexHEN (the engine) runs our scripts around each app's own code.
2. `capture.js` catches the app's module loader on its first call, then `look.js` wraps **every module before it runs**. Sizes and styles have to change there, because the menu reads them only once.
3. `home.js` runs later and only hides Sony's tiles.
4. Drawing is changed by wrapping `jsx`/`jsxs`: we see each element's type and props before it is drawn and can change them or put something around it.
5. Script to engine: a `console.log` line `[nexHEN] BetterPS5 move <ID> <tab>`. The engine writes `/data/BetterPS5/tabs.json`.

`look.js` runs in all four apps. Anything meant for one app needs a check of `APP`, and `look_test.js` checks that home's changes stay out of the page.

## 2. Layout

Screen is 1920x1080. Sony's values: tile 106, selected tile 168, top bar 126 high, `MINIMIZED_EXP_MARGIN_TOP` 48, `VERTICAL_HEIGHT_CHANGE` 40. Ours: tile 196, selected 248, row at 718, the page's top part (logo, text, Play) 283 higher (`PLAY_UP`), 20 between the selected tile and its neighbours (`GAP_NEXT`).

| To change | Do this |
|---|---|
| Tile size | The constants `EXPERIENCE_SIZE`, `SCALED_EXP_SIZE`, `EXPERIENCE_SCALE`, plus the heights in the row's style sheet |
| Row's place | `experienceSwitcherWrapper.marginTop`. Also take the difference off `MINIMIZED_EXP_MARGIN_TOP`, or the tile shrinks to the wrong place on Down |
| Page's place | `top` on the 1920x1080 box (props `hubUrl`, `focusLayerName`, `style`). It sits under the row in the layout, so lowering the row pushes it off the screen |
| Logo, description and Play | The style `coverContainer` in the game page (the sheet that also has `highlightSection`). Move this one, not the parts in it |
| Slide along with Down | `homeContainer.transform[].translateY` is Sony's own slide: 0 on the tiles, about -157 on the page. Interpolate from it |
| Room next to the selected tile | The last `translateX` in `selectedN.transform`, interpolated (found by ZhiThemes) |
| Logos cut off at the top | The game page's list has `postEffect: {type: "edgeFade"}` and `overflow: "hidden"`. Take the effect off and set it to visible |
| Trophies card | `wrapper-trophy-tile` inside `item1`, a finished element. We draw the same one again to the right of Play (`Trophies`, `Side`). Few games have it |
| Play time | `timePlayedTagOnCoverFocusLayer`, in the right half of `posterFocusLayer`. It goes above the trophies card |
| Fade the home screen out | An animated `opacity` on the style `homeContainer` (`veil`) |
| Small name next to a tile | Element with `animatedStyles`, `index` and `experience`. Keep it on NPXS tiles, they have no big title |

**Failed**
- Hiding the row the trophies come from: with `display: "none"` they never load, with `captureFocusIfNoFocusableChild: false` Down still goes there. **An `opacity: 0` View around it works:** it loads and can't be selected.
- `marginTop` on the page element: it is only a number handed to the page app.
- Moving single parts of the logo area: the description stayed behind the tiles.
- Moving an element by its style without a guard: Sony hands the same style to an inner part, so Play moved twice. Give the inner one a copy of the style.
- Showing the library's page above the tiles: its grid is too tall. It stays below until you go down to it.

## 3. Moving around (focus)

The most fragile part. What is true:
- Areas are linked by name in `focusCustomSettings`: `upCandidate`, `downCandidate`, `leftCandidate`, `rightCandidate`, `canMoveUp` and so on.
- **The PS5 reads a page's links at the moment you enter it.** Changing them while you are inside does nothing.
- **Names work only inside one app.** Home can't link to a card in the game page, or the other way round.
- The page area (`testID` `experience-switcher-focus-layer`) has no name of its own. Without one nothing can link to it, so we call it `betterps5-page`.
- That area's `onHighlight` slides the whole menu up. We skip it when you come from above.
- The tabs are `space-switcher-<tab>`, the top bar `space-switcher` and `home-system`.
- Every tile has a `tile-item-focus-layer`, all drawn at once. The one you are on is the last one that got `onHighlight`.

Our order: tiles, Up to Play, Up to the top bar, and back the same way, so Down from the bar stops at Play first. Right from "..." reaches the trophies card. Down from a tile does nothing, except on a library, where it goes to the list. A game opened from a library still has Sony's whole page with all cards.

**Failed**
- Changing the links after entering the page: too late.
- Hiding the cards with `focusable=false`: no effect. With `display: none`: focus went to the invisible card. Drawing only the inner layer as nothing: focus landed on its empty outer layer (`item1`). The outer `item1`, `item2`... have to go.
- Giving the page only one row through `scenes`: the page went blank.
- Taking Play away on the cards without changing the links first: Up went to the top bar instead of the tile.
- Using "the last tile drawn" as the selected one: gives a neighbour. This once opened another app's Options menu, with Delete in it.

### Where a row starts
- Sony starts Games and Media on the **second** tile, because the Store or All Apps is the first. We hide those.
- `findSelectedExperienceId` decides. At start it gets the row **with** the hidden tile and `prevExperiences: []`. For Circle, L1 and R1 (`focusSpaceDefaultPosition`) it gets the row **without** it, no `prevExperiences`, and NPXS40063 as the selected tile. Both ask with the second visible tile as `fallbackId`; we give the first.
- **Failed:** calling `onFocus` and `updateSelectedExperience`, or the list's `focus`, after Sony's jump. Nine variants, no effect.
- **Failed:** swapping `getDefaultFallbackId`: our version was never reached.

### The home button
- Held down, it sends the home screen `pshomeui:navigateToHome?bootCondition=psButton&lastFocusTitleId=NPXS40002` (the same event as below). Our pages lie over the home screen, so nothing happened until we close them ourselves (`circle()`, fixed 2027-01-02). Circle on one of Sony's pages sends `bootCondition=unknown`.

### Circle on a page
- The page doesn't handle it. The PS5 sends the home screen a link, `pshomeui:navigateToHome?lastFocusTitleId=NPXS40002` (event `urlVshNMApplicationLinkingPS`), and Sony's answer only works in Games. In the other three tabs nothing happened at all, not only in the App Library.
- **Worked:** keep a `ref` to each tile's `tile-item-focus-layer` and call `focus()` on the one you were on.
- **Failed:** `focusSpace(tab)`: no effect. `focusSpaceDefaultPosition(tab)`: goes to the first tile, and does nothing when told to choose the tile that is already chosen.

## 4. Tabs and rows

- Tabs are `spaceIds`, `textBySpaceId` and `accessibilityLabelsBySpaceId`. Ours are `betterps5_homebrew` and `betterps5_emulators`; Sony's are `game` and `media`.
- Rows come from `AppBrowseItemAccessor` (`setSearchCondition`, then `getItems`). A home row asks with `filterTypeDispLocationExperienceSwitcher` and `filterTypeDispLocationSpace`, 14 at most, and ours keep that limit: the last used 13, then the library. We add `filterTypeInstall: "installed"`, or games the PS5 only knows from the account fill the row. Without those two filters it gives every app, last used first, with the libraries last.
- Sony's L1/R1 only know Games and Media, so ours replace them in `useSpaceFocus`. Return the **same** functions while Sony's stay the same, or the menu redraws for nothing.
- **An empty row can take the whole home screen down (from code).** An empty tab shows ProsperoStore, or else the Game Library.
- To refresh the rows, send the menu Sony's own notice that the app database changed (`onDatabaseEventVshNMDatabaseEventModule`, see `place()`).
- Which tab: your own move, then the list, then a guess. **The ID alone isn't enough:** Just Shapes & Beats and Playden are both `FAKE...`, and BlackBox shares PPSA11453 with a real game. Shared IDs also need the name.
- The rows differ per PS5 user. `tabs.json` is shared by all users.

### The libraries' lists
- Same `AppBrowseItemAccessor`, but `getItems(context, columns, from, limit)` and `getTotalCount(context)`, which is the number above the list. Leaving an app out needs both changed (`shelves()`).
- **Ask for the count and the list at the same moment.** Waiting for one first never got an answer, because the library already asked its next question about the same list. The App Library was empty then.
- **One library per tab.** Every tab ends with a copy of the Game Library's tile with its own `titleName` and `hubAppUri` `pslibraryhub:main?space=<tab>`. In the library app `queryParams.space` has our tab, but Sony turns every space it doesn't know into `game`. So we remember the tab for each context when it is made (`createAdapter().ctxId`, `tabs`, `opened`) and filter list and count ourselves. Two libraries can be open at once.
- A hidden app stays in the library of the tab it goes back to.
- The answers have every app's name, which settles IDs that two apps share.
- **Refreshing an open library: turn its sort around and right back** (`reshelf()`). The list, number and gap are right at once, and the order you chose stays. Nothing of the other order is drawn, only an empty list for about 0.3 s, and you are on the first tile after it. Both calls have to come after the press (`setTimeout`), or React puts them together and nothing happens. The second one must use the newest `sortFilter`. Picking the sort that is already on does nothing.
  The list is `installed_grid`, in the Media Library `installed_media_grid`. That one has no sort button, but the same `onSortChange`. It wants `{value: {fieldName, direction}}`.
- **What failed for that:** the database notice, with and without the user, and keeping its `setEventListener` handler (it sets none). For a library that isn't open the engine reloads the whole library app (`freshen()`, the line `[nexHEN] BetterPS5 library`), since 0.1.2 after every move too, not only for "Show system tools".
- **Thrown out of a library: fixed.** An app that comes back from hidden is first in its row, and `findSelectedExperienceId` took it for a started one and went there, which closes the library. Same for an install that finishes. While a library is in use (`within`), a first tile that wasn't in the row before doesn't move you.
- **The sort menu comes by where the app menus do**, without an app, and had our "Move to" lines for the last tile. Only menus with a `MENU_ID_` line are an app's.
- **A library keeps its list while its tile stays selected** (issue #3). Leaving and entering it again isn't enough; selecting another tile or tab is. After a move inside the library home reloads it once you are back on a tile, about a second later. The same happens when an app came or went (`row()` compares the IDs).
- **An empty library** gets `noItemsEmptyOptions` (`headerText`, `mainText`, `buttonLabel`, `onPressMainButton`, plain strings are fine). Sony's button goes to the PS Store; ours opens the store on the library's tab (`emptyShelf()`, issue #1). Down from the tile doesn't go into an empty library while it still loads, Cross does.
- **A library's tabs** are the children of the element with `navType` and `defaultTab: "installed"`. "Your Collection" and PlayStation Plus only come with a PSN account and show every app of it, whatever our tab is, so Homebrew and Emulators keep only `installed`. Tried on 14.42 with a made-up second tab, because this PS5 has only one.
- Which tab a library is for: read the context that has `queryParams` (`shelfSpace()`). Two can be open at once, so the last one opened isn't always the one being drawn.
- **`OperationCanceledException: AppBrowseItemAccessorAdapter`** in the log (issue #2, 13.60 and 14.42): the PS5 cancels a library's question when you move on. When Sony's own question was cancelled too, we no longer log it as a failure. Couldn't be provoked on the test console.
- Payload Manager (PLDM00001) and ShadowMount+ (FAKE10101) are left out everywhere unless `"tools": "on"` is in `tabs.json` (Settings > Home Screen > System Tools > Show system tools).

## 5. Options menus

There are three, all different:

| Menu | How it is changed |
|---|---|
| On a tile | `fetchExperienceOptionsByTitleId(id)` gives `{id, label, disabled, actionId, actionUrl, subItems}`. A submenu is `subItems`; a choice arrives in `onDeeplink` with our own address `betterps5:move?ID,tab` |
| "..." next to Play | Sony's own opens behind the tiles and only offers "View Product". We open the tile's menu instead |
| In the libraries | `contextItems`: finished elements, no submenus, so each tab gets its own line |

- **A menu that runs off the bottom:** `menuStyle: {menuPosition: "right", verticalAlign: "bottom", collision: "fit"}`, Sony's own values from the game page.
- **Which app a library menu is for:** in the Game Library `titleId` is on the menu. In the App Library it isn't; use the tile you are on (`testID` `Tile`, the ID is its `name`) and only while the menu is open.
- **Failed, and dangerous:** the last ID the library asked the system about (`getOptionMenu`). It asks about every app when the page opens, so it was always the last tile.
- **Failed:** the elements' `_owner`. It is empty in Sony's build.
- **Sony's Delete doesn't work for homebrew in a folder:** the tile goes, `/data/homebrew/<ID>` stays, and ShadowMount+ had it back on the home screen about a minute later (14.42, 2027-01-02). So for those (`mounted` and `homebrew` in `look.js`) the line opens our own question from Storage, for one app (`bin`).
  Games and installed packages keep Sony's. Sony's page for deleting several at once (`MENU_ID_APPLICATION_MULTI_DELETE`) would leave the folders too, not handled. An app ShadowMount+ doesn't know gets Sony's Delete the second time.
- **One of our pages opened from the library:** the library is an app of its own, so after the page closed nothing was selected and no button worked except the home button. Now the library's tile is selected 80 ms after closing (`ashore`, tried on 14.42).
- "Keep in Home" isn't in that list, it comes from `useKeepInHome`.
- IDs of the lines start with `MENU_ID_`, see `USELESS` in `look.js` for the ones we remove.

## 6. Talking between the apps

- Use Sony's `VshNMApplicationMessageRouterModule`: `Register(target, name)`, `Send(target, name, data)`, received as `onMessageVshNMApplicationMessageRouter`. Our targets are `betterps5-home` and `betterps5-library`.
- It carries L1, R1, Options and "..." from Play to home, and moves between home and the library.
- L1/R1 on Play never reach home by themselves. Catch them on `testID` `hubsdk-content-view` in the page.
- A page opened from the Game Library (`isStandaloneMode`) has no home behind it: leave it as Sony made it.
- **Decided against:** going through the engine, because it would run a script in one app from another app's thread.

## 7. Top bar, our pages and pictures

- **Sony's bar buttons take `iconId`, `title` and `onPress` as props.** Changing those on an existing button is enough, no new elements needed. The first is nexHEN's own (title `BetterPS5`), then `testID` `system-search`, `system-settings` and `system-profile`. The name shows under a button by itself when you are on it.
- `iconId` is a name from Sony's set (`cart`, `usb_storage`, `settings`, `undo`...). Those also get their dark version when selected. An icon from a file doesn't, that was the blank white ++. The ++ is a picture in front of the tabs now, not a button. The names are listed in ZhiThemes' `editor.html` (`SYSTEM_ICONS`). A wrong name shows nothing (`games` did).
- Triangle on a tile jumps to the first button on the right. That is not "Up", so the bar's own `onHighlight` sets `cameFromAbove`, or Down from there slides the page up.
- L1 and R1 do nothing while you are on the top bar.
- nexHEN's button still needs its exact lengths in the app's code: link 16, icon path 33, title at most 39.

**Our pages** (`Pages` in `look.js`). They use Sony's own parts, sizes and spacing.
- They use `Modal`, as Sony's profile menu does. It keeps the controller inside, and closing it returns to the button you came from.
- **The PS5 closes a `Modal` on Circle whatever `onRequestClose` does.** To go back one page, catch `onBackKeyDown` on the page itself and return false.
- After the page or its lines change, nothing is selected any more: call `focus()` on the `FocusLayerPS` around the lines, or on one line.
- **Our background (moving light, cyan unless another color is chosen)** takes the place of every standard one of Sony's. All of them go through `SceneControl.setBackground`: `bg_hub_default` for apps without a picture (also the `fallbackUri` of all others), `bg_NPXS40071` and `bg_NPXS40139` for the libraries. An empty `uri` is the PS5's own warm light, the one Sony's Settings has (found by ZhiThemes). We give our `light-<color>.png` and `basemat: "None"`, which leaves out Sony's dark shade.
- **It moves:** `Light` shows `beam.png` three times, turning around a point above the top left, in a layer under the home screen (`homeContainer`). It stands still while a game is in front (`AppState`). Sony hands the style of `homeContainer` on to an inner part, so without a copy the light was drawn twice.
- **Eight colors (2027-01-01).** `COLOURS` in `look.js` is the list. `make_light.py` reads it and makes one dark picture each; the ray is one white picture that gets its color with `tintColor`. A new color also goes into `tabs.h` and `starter/main.cpp`, and `look_test.js` checks that. All are kept so dark that white text has at least 4.5 to 1 on the brightest spot.
- **Seen on the PS5 (2027-01-01):** `tintColor` works on our own picture, the color changes at once, stays after the menu reloads, and Sony's Settings has it the next time it opens, because that app starts new every time.
- The pictures come from `menu/make_light.py`. PS5Upload refuses single files over some size between 190 and 270 KB.
- **Sony's own Settings (NPXS40008) is another app.** Our code there only sets the still picture, 500 ms after the app is in front. **(from ZhiThemes' code)** Doing that while the app starts crashes the menu, and so does putting an `Image` inside its `RCTScenePS`. Works on 14.42, opened twice (2027-01-01).
- **A game's music** goes through `SceneControl.setSystemBgm({src: ".../snd0.at9", type: "AppSnd0"})`, and Sony itself sends `null` (or `src: null`) for a tile without music, which gives the PS5's own quiet sound. Behind our pages we send `null` and give the song back when they close (tried on 14.42, 2027-01-02).
- Keep the last picture Sony asked for and give it back when our page closes. `dimBackground: false` on the `Modal`, or everything behind it is much darker.
- **Fades:** the `Modal` fades in as long as you ask. On closing, the text of our pages was gone after about 100 ms with `hide.duration` 530, while the store page fades the full time. Cause not found. So those pages fade themselves and the window closes after that (`Fade`, `leaving`). A fade needs 80 ms before it starts, or its first part gets lost while the page is drawn.
- While a page fades out, `sceneFocusable: false` on the `Modal` gives the buttons back to the home screen. Without it a quick press after Circle was lost.
- `ContentListItemPS` has no setting for a bigger name. The lines with a picture are our own: a focusable `View` in a `FocusLayerPS` with `focusStyle: "listItem"`, which gives Sony's frame.
- Only pick the first line again when a list lost a line. Doing it on every change threw the selection to the top in Settings.
- Text sizes have to be from Sony's list: 72, 54, 45, 36, 30, 27, 24, 21, 18, 15. Others reload the home screen **(from code)**.
- `IconPS` can't be coloured. Put `IconPS.getImageProps({iconId}).source` in an `Image` with `tintColor`.
- App pictures: `icon0PathWithTs` without the `?ts=`, as `file://`.
- Open an app: `LinkingPS.openURL("psgm:play?id=PPSA99000")`. Sony's settings: the Settings button's own `onPress`.

More buttons, a side bar, folders, video backgrounds and own fonts exist in ZhiThemes **(from code)**. A grid on the home screen and a screen colour that follows the app are unproven.

### Starting apps, and apps without files
- **Every way to start an app ends in one system call:** `NativeModules.VshNMApplicationLinkingPSModule.OpenURL("psgm:play?id=<ID>")`, from a tile, from Play and from our own buttons. `LinkingPS.openURL` is only one of the ways there, so watching that misses tiles and Play.
- An app that a mounter put there has its picture in `/user/app/<ID>/`, an installed game in `/user/appmeta/<ID>/` (or `/user/catalog_downloader/`). Tiles such as Payload Manager open a web address (`deeplinkUri` is `http://...`).
- So: picture in `/user/app/`, opened with `psgm:play`, and `games/info` of ShadowMount+ says 404 means the files aren't there, usually because the drive isn't connected. We show our own message with "Open anyway", because another mounter could have the app. Without an answer the app just starts.
- Sony moves an app to the front the moment you press it, also when it can't start.

### Install from USB (`usb...` in `look.js`)
- **The menu can use `fetch` to `127.0.0.1`.** ShadowMount+ (port 10101, API in its `docs/api.md`) lists packages, installs them and tells the progress, so we have no installer of our own. Pictures load from it too, as `http://` in `leftImage`.
- **Worked on 14.42 (2026-12-30):** installing an 18 MB homebrew .pkg from our page, alone and through the queue, with Sony's own messages. The file was in `/data`, not on a USB drive.
- A package cut in half is still listed as `installable`. It fails after 3 seconds with `0x80B21101`, leaves no tile and doesn't hang.
- The installer refuses to queue an update or add-on without its game, and takes 32 at a time.
- A real USB drive is read (2026-12-31). Each package has a `version`, shown when two have the same name. Not tried yet: installing from it, several packages at once, a big one, Stop, and pulling the drive out.

## 8. Reloads, crashes and rest mode

- After a crash the PS5 restarts its menu in 6 to 10 seconds and the starter adds BetterPS5 again. After a second crash it stays Sony's until a restart.
- Waking from rest mode also restarts the menu. That isn't counted as a crash. kstuff and the mounter kept running.
- A reload of the menu waits while a game is open, so our Store button can come back late.
- Moves survive a reload because of `tabs.json`. Anything kept only in a variable is gone.
- 12,634 random presses in an hour and four idle hours gave no error (2026-12-30, step 2 file with the newer look).
- **Night test of 2027-01-01, about 5 hours on one menu:** all 28 store apps, 15 rounds of repeated installs, 100 quick opens in a row, 40 menu routes and 3 idle hours. The menu never restarted and our logs had no error. Not covered: rest mode, another user, a forced crash, a real restart.
  - Surround Sound Studio (PPSA99051) crashes at its own start, 4 of 4 tries (signal 11 right after it loads). Taken out of our list on 2027-01-01; try it again when there is a new version.
  - ScreenTester5, CD Player, ProsperoRadio, Media Player Classic and Spot5 stay open but are black over the remote connection, even after 35 s. CD Player does show a picture on the TV; the other four weren't looked at.
  - Removing an app right after installing it failed once in 60 rounds: its folder couldn't be moved while the mounter was scanning. `moved()` in `installer.h` now tries for 5 seconds; 12 rounds of five apps without a failure after that.
- One old error is harmless: `JavaScriptBundleDecryptor::Decrypt` not found. It is there before our code loads.
- Only one tool may change the menu at a time (nexHEN, ZhiThemes, etaHEN and others).

## 9. How to test

1. `node menu/look_test.js`, then `./build.sh`. The stand-in menu isn't Sony's: give it the exact shapes seen on the console. Twice it hid or invented a problem by being too simple.
2. Quick try without a restart: not any more. Until 2027-01-01 the menu took `/data/BetterPS5/look.js` instead of the built-in look and reloaded by itself. It was removed for the release, as any program on the PS5 could have changed the menu that way. Now: load the new file and use "Restart the home menu".
   - **A new `betterps5.elf` without a PS5 restart (worked 2027-01-01):** close every app, stop our starter and store helper, delete `/system_tmp/BetterPS5/menu.txt`, take the menu down with `crash-test.elf`, then load the new file. kstuff and the mounter keep running. This doesn't test the start after a real restart.
3. A C++ change goes into `menu/nexhen.patch` before building, because `build.sh` resets nexHEN's source.
4. Log: `/data/BetterPS5/logs/`, longer than one read, so fetch it to the end.

**Rules that came from mistakes**
- Look at the screen before every confirm in an Options menu. Blind presses once hid an app, with Delete one line below.
- Check that no game or app is open before pressing or loading anything.
- After a reload, wait until the rows are there. Early presses land somewhere else.
- When something is wrong, turn our look off (`look.js` with only a comment) and do the same in Sony's layout. That shows in a minute whose fault it is.
- Heavy logging slows the menu and changes the result.
- If two fixes fail, log what the menu really passes along before trying a third.
- When moving code, list every case the old code handled. The Circle case got lost that way.
- A wrong name for a native setting can crash the whole menu, and after a second crash BetterPS5 stays off until a restart. Use only names read from the console.
- Copying an app to the PS5: put it in a folder ShadowMountPlus doesn't scan, set `0777` on everything, then move it to `/data/homebrew`. It showed up by itself within 20 seconds.
- Test every tab. Circle was only ever tried in Games, and was broken in the other three.

## 10. Still open

- **Name of the wrong app: fixed.** When an app is started without its tile (our Store button), the row puts it first and jumps there, but `findSelectedExperienceId` keeps the old selection. It gets the old row as `prevExperiences`, so we give the new first app when the first one changed and the old first one is still there. Hiding the first app must not count. It didn't happen every time, and passed one try after the fix.
- The message after a crash was too long and is shorter now. Not seen on the screen yet.
- **CE-105773-3 when opening a homebrew app: solved.** Its folder was on a USB drive that wasn't connected. The PS5 keeps the tile, but there is nothing behind it to start. An app with its folder in place has `/user/app/<ID>/mount.lnk`; this one had none. BetterPS5 now says so itself, see part 7.
- **CE-105773-3 on Payload Manager's tile** came up over the remote connection only, it opens with a controller. Cause unknown.
- An app the PS5 opens over the menu, like search inside the Game Library, hasn't been checked for the hidden tools.
- Not tested: another PS5 user with the new tabs, hours of normal use, other firmware, and starting apps after many hours.

## 11. What a big page can do (measured 2026-12-30)

Tried on the console in a page of ours, with the pictures (256x256) and names of 311 store apps on the PS5's disk. Holding Down and Up, recorded over the remote connection at 60 pictures a second.

| Layout | Until all is drawn | While scrolling | Memory |
|---|---|---|---|
| Grid, `FlatList` with 6 columns, only draws what is near | 24 pictures in 0.25 s | Smooth. The script stalled for up to 0.07 s, which wasn't visible | +43 MB |
| 311 at once in a `ScrollView` | 0.36 s for all (pictures were loaded before) | Smooth, no stalls | +37 MB |
| Rows to the side, a `FlatList` each, in a `ScrollView` | 24 pictures in 0.16 s | Smooth both ways, no stalls | +6 MB (loaded before) |

- Memory doesn't grow: 962 MB before and 957 MB after five more visits to the grid. It isn't all given back after the first one either.
- **A tile you can select:** `View` with `focusable: true`, `onFocus` and `onPress`, as Sony's own tabs. `TouchableOpacity` and `Pressable` work too. Sony's moving frame comes by itself, around the whole box, so put the name outside the box if only the picture should have it. `FocusLayerPS` with `focusable` gets selected, a press on it wasn't tried.
- Going up, down and sideways through the tiles, scrolling along and fading the edges all work without any code of ours.
- **Pictures from the internet** load by themselves over https, also .webp and full screen (0.57 s). Draw the title after the picture, or it lies under it.
- **Typing:** `TextInput` opens Sony's keyboard, and `onChangeText` gets every letter at once.
- Our whole page is drawn again on each `redraw`. Fine for one app; a big page needs its list kept apart from the progress.

**Not tried:** video, slow internet with hundreds of pictures not on the disk yet, a second PS5 user, larger text.

## 12. The name in Sony's menu (renamed from PS5++ to BetterPS5, 2026-12-30)

The engine writes some of our texts over Sony's, where the space is fixed. The build stops when one is wrong.

- Link of our button: exactly 16 bytes, `BetterPS5?Tab=01`. nexHEN's `?Toolbox=` was too long with this name.
- Icon path: exactly 33 bytes, `/user/data/BetterPS5/assets/i.png`. That is why the file is called `i.png`.
- Label of the settings row: as long as nexHEN's own, `★ BetterPS5 Options`.
- "Debug Settings" can only be replaced by 14 characters or fewer.
- `look.js` finds the Store button by its title. `HOMEUI_NAV_TITLE` in the engine and that check must stay the same.
- A quick-change `look.js` only works with an engine of the same name: `__ps5ppLook` became `__betterps5Look`.

## 13. The store page (`Shop` in `look.js`, built 2026-12-30, first tried on the PS5 the same day)

- `stack` holds the pages you came through, and each remembers the tile you were on (`at`). Circle takes the last one off.
- After a page change nothing is selected, so the tile to start on is wrapped in a `FocusLayerPS`, and `focus()` is called on that. The tile is chosen once per page: moving the layer to another tile later makes both new, and the selection is lost.
- Moving and progress must not redraw all tiles. `Say`, `Art`, `Bar` and `Percent` listen by themselves (`useShop`, `tellShop`). `redraw` is only for another page or another install step.
- `aimed` is the app you are on. The top of Discover shows it, and Square installs, opens or stops it.
- The moving light is behind the store. Only the first rows of Discover and an app's page have the app's own picture over it.
- `assets/shade.png` lies over the big pictures so the text stays readable. `LinearGradient` isn't known to exist in Sony's menu.

**Works on the PS5 (14.42):** L1 and R1, the selection starting on the right tile and returning to it after Circle, the button icons, the art and shade, one-line names, installing, stopping, updating, removing, two installs in a row, search.

**Not tried there yet:** Square, large screenshots (some are 3840x2160), smoothness.

**Scrolling, one press per tile.** This took several tries:

| Tried | What happened |
|---|---|
| Sony's `ScrollView` | It can be selected itself (a frame around the whole row), and creeps about 50 px per press before it goes to the next tile, like a cursor |
| The same with `focusable: false` | No frame anymore, still creeps |
| Also `scrollEnabled: false` | Straight from tile to tile, but `scrollTo` does nothing then |
| `Animated.View` with `transform` and `useNativeDriver: true` | **Works.** Tiles off the screen can still be selected. We slide the page ourselves (`reveal`), with places from `onLayout` |
| `overflow: "hidden"`, or a `ScrollView` around it, to cut off what goes past the top | Doesn't cut anything off |
| Fading those rows out with `opacity` 0 | They can't be selected anymore, so Up skips them |
| `opacity` 0.02 | **Works** |

- **A wrong kind of value for a native setting crashes Sony's menu.** `edgeFadePadding` wants an object, a number gave CE-108262-9. Look a name and its kind up first, never guess.
- **Left and Right go to whatever is nearest, also in another row and off the screen.** Right on "My apps" went to a tile below it, because the search button is further away. The last thing in a row returns false from `onRightKeyDown` (`stay`), the first from `onLeftKeyDown`, and with a big gap they name their neighbour (`to`).
- Something that disappears while you are on it (the progress at the top, a small button) loses the selection. Go back to the start tile or the big button then.
- A list that changes its order while you look at it moves the tile away from under the selection. My apps is sorted once per visit.
- **Typing:** `TextInput` with `placeholder`, `defaultValue`, `onChangeText` and a `style` is fine. Sony's keyboard opens below the field and covers the left half of the screen, so results belong on the right. Circle closes only the keyboard. Another project had its menu crash with Sony's newer `TextField`; we don't use that.

**When testing with the controller from the PC: a picture before every Cross that installs, updates or removes.** Pressing a remembered route went wrong twice on 2026-12-30: once through the jump above (it installed an app), once because a list had a new order (it started an update nobody wanted, stopped in time). A third time on 2026-12-31: one Right too many ended on the profile instead of Settings, and Cross, Down, Down, Down, Cross there is **Log Out**. It closes the open app, and Remote Play refuses to connect (80108bff) until somebody logs in with the controller. So also a picture before the Cross that opens something in the top bar.
- The store asks the helper `GET /open` when it opens and `GET /apps` after an install. Only the first may change the list. A new question to the helper also has to be added to `menu/look_test.js`.
- The question "Did it work well?" is the first row of Discover, but the page still starts on the first new app: `first.current.at` is set before the row is made, or the first thing that is made gets it. Its buttons go away after an answer, so the selection is sent back to that pick (2026-12-31, tried on the PC; on the PS5 the start on the pick, No and the older version were tried).
- The top follows the tile you are on, also for Yes and No, and said "See more" for Cross there. `cross` on what a tile aims at changes that word.
- **Never set the PS5's clock back.** Sony's `SceJSCd` (NPXS40000) then waits too long, is taken for frozen after 32 seconds and stopped: "System Software Error", CE-108262-9. Also with steps of 2 seconds. Forward is fine, tried with 2 minutes. The menu itself goes on (2026-12-31).
- **A new menu part (`shellui`) only goes into a menu that just started**, so changing the engine needs a PS5 restart. `look.js` and the store helper don't.
- `sceVencStartEncode` is shared by recording and Remote Play. Don't touch it.
- **Shop redesign (2026-12-31).** No picks by us anymore. Discover is made from the list itself: new and updated, something like an app you have (another one every day), popular, the ideas, and at the end every app.
- **The lower part of Discover (ideas and all apps).** Ideas are a row of big pictures or one wide banner, in turn. The top with the app's name goes away there (`sight.lift`), and the page moves up by as much.
  - **Holding Down went on after you let go (fixed 2027-01-01, measured on 14.42).** The PS5 repeats a held button every 50 ms and keeps the presses it can't handle yet. Each new row
    drew all 300 tiles again, 220 ms a step, so it went on for 0.5 to 0.7 s. `useShop(what, value)` now draws a part only when its own value changes, and the rows of `grid` come 8 at the start
    and then one by one (all 44 at once took 0.6 s). Now: 50 ms a step, and it stops within 0.05 s, up and down. Anything that runs on every step has to stay well below 50 ms.
  - **A new `Animated.View` starts with the value from before the fade**, because a fade with `useNativeDriver` doesn't tell our script where it ended. So `Say` keeps its box, also when it is empty.
    Without that the app's name shone through between the tiles of All apps.
  - Parts come while you scroll (`Later`, `page.deep`), so the PS5 doesn't load every picture at once. `photo()` asks for pictures at twice the size on the screen or less, because they are up to 1920x1080 in the file.
  - Up jumped to the tabs instead of the row above, because the tabs were closer than a row that is off the screen. So the top bar can't be selected in the lower part (`Top`, `sight.low`). L1 and R1 still change the tab.
  - On the PS5 (2026-12-31): one press per row down to the last app and back up, about 0.2 s per step, and a banner opens and closes to the same place.
- **Choose your store (2026-12-31).** A page in our Settings. `SHOPS` has the other stores we offer, only ProsperoStore and RecompStore: the rest of the "store" group in ProsperoStore's catalogue is mostly for downloading commercial games, or its description doesn't say what it offers.
  - The choice is kept with the moves, as `"shop": "PPSA99000"` in `tabs.json`. The engine checks what it saves (`menu/tabs.h`), so **a new kind of choice needs a new `betterps5.elf`** and a PS5 restart. Until then it works, but is forgotten when the menu restarts.
  - The Store button opens the chosen store only while it is on the PS5. When its files are gone, the message about it has a button back to our own store.
  - An app that another store updates isn't a problem for ours: the installed version is read from the app itself (`Installer::version`).
  - On the PS5 (2027-01-01): choosing ProsperoStore, opening it with the Store button, closing it, and going back to ours. The mounter wasn't stuck after it (it was once). Not tried: keeping the choice after a restart, RecompStore, and a chosen store whose files are gone.
- **Filters are the `tags` in the list, as the words on the screen.** The code has no list of genres, so a new one doesn't need a new BetterPS5.
- **A list that opens (`Choices`):** every line has its own `FocusLayerPS` and names its neighbours in `onUpKeyDown` and the others. In the browser version, Down went to a tile behind the list without that.
  - **Too many filters for the screen (fixed 2027-01-01, seen on 14.42).** From 12 lines on, the list is a `ScrollView` of 10.8 lines: Sony fades its ends, and with 10.5 nothing of the next line was left to see.
    `scrollTo` does nothing before the list is drawn, so opening on a chosen filter far down showed nothing selected. It scrolls in `onLayout` now.
- **L1 and R1** change the tab, and on an app's page go through its pictures. The icons for it are only on the full-screen picture.
- **A text size that isn't in Sony's list (part 7) reloads the home screen.** It happened with 28 in the list. Both test programs now stop on one. The reason is in the system log, not in ours: look for `reportFatalException`.
- **Sony's icons are pictures of 128x128** (`cxml://ui3/iconid_...`). Drawn much smaller they get rough edges, so `icon()` sets `source.resize` to twice the size on the screen. `check` can't be loaded on 14.42, `done_checked` can.
- Names of Sony's icons: the full list (953) is in PS5-Theme-Studio's `editor.src.html`. An unknown name shows nothing, so look there first.

## 14. Our Settings (rebuilt 2027-01-01, tried on the PS5 the same day)

- **Laid out like Sony's:** a main list, and behind a category the groups on the left with their lines on the right (`Sides` in `look.js`). Going over a group shows its lines; Right or Cross goes into them; Circle goes from the right to the left first, then out.
- **The order:** PS5 Settings; how it looks (Home Screen: Background, Moved Apps, Hidden Apps, System Tools); playing (Games and Performance); getting apps (Store and Installing); their space (Storage); looking after it (Backup and Repair); About, which now has System Information and Credits. There is no advanced mode: every setting always shows. Rule for new settings: they go to the group they are about. All lines have to fit on one screen. Every line there needs an icon, or its name stands out of line.
- A group without lines to press (System Information, an empty list) can't be entered, and an empty storage part is skipped.
- **Storage** gets its numbers from the mounter: `storage` for the drives, `games` with `include_size` for the apps. "Other" is what is left over. Tools like the mounter only show with "Show system tools".
- **Deleting** asks first and starts on "Keep". An app from our store goes through the helper; an app in a folder is deleted with `games/delete` and then `games/uninstall`; an installed game only needs `games/uninstall`.
- **Backup** is `BetterPS5-backup/settings.json` on the USB drive, logs go to `BetterPS5-logs`. Restoring also undoes what was changed after the backup. The first version didn't, and the test in `look_test.js` caught it.
- **Restart the home menu:** the helper writes a file, the starter takes the menu down and doesn't count it as a crash. Back with BetterPS5 in under 45 s. Refused while an app is open.
- **Restart the store:** the helper ends itself and the starter starts it again within 30 s.
- **The counter** reads what to show from the file `fps`. With everything on in a game: FPS, Low, CPU, Fan, RAM.
- **Fan in the counter** is `sceKernelGetCurrentFanDuty` / 1024, the fan's power and not its real speed. On 14.42 (CFI-2116): 131 (12%) on the home screen at 39 °C, 236 (23%) with GTA VI open at 45 °C, and the counter showed the same 23%. Aiming for 45 °C changed nothing while the PS5 was cooler than that. Someone reported 12% with a loud fan (2027-01-02); not seen here, and not yet tried with a hot PS5.
- **Never load every processor core from a test**: 13 busy threads froze the whole PS5.
- Sony's icons `ps5`, `home`, `storage` and `system` work on 14.42.
- After closing a game our Settings page was still open, so the first presses landed there. Look before pressing.

## Long lists in the store (2027-01-01)

- With 139 games in one tab the PS5 loaded all icons at once, in any order, and the top row still had holes after more than 3 seconds. Now `Icon` shows a
  picture only when you are within 5 rows of it (`page.seen`); the tile and its name come 4 rows earlier (see below).
- The sentence at the top of Discover is one line. What an app needs ("Needs your own copy ...") is cut from it and put next to the size, or nobody could read it.
- The tests use `menu/test_apps.json`, a fixed list of 27 apps, because `store/apps.json` now changes with every copy.
- The starter brings a stopped store helper back by itself. To load another one, stop it, let it come back, stop that one and load yours within 30 seconds.
- **Taking the menu down on purpose counts as a crash.** The script that loads a new build without a restart did that, and could not delete the note (`menu.txt`, PS5Upload refuses that folder). The second time in one console session BetterPS5 stayed off until a restart. So: at most one such load between two restarts.

## 15. BetterPS5 updates itself (built 2027-01-01)

- **Parts:** `store/update.h` (what is offered, downloaded and started, tested on the PC), the store's helper (looks and downloads), the starter (picks the version and changes to it), `updatePage` in `look.js` (asks and shows).
- **A new version never replaces the file someone loads.** It gets its own folder, `/data/BetterPS5/update/<version>/`, with `betterps5.elf` and `note.signed`. The loaded file looks there first and starts a newer one instead of itself.
  So it doesn't matter if that file came from Payload Manager, a PC or a USB drive.
- **The note** (`update.signed` in the release) has the version, size, SHA-256, firmwares and what's new, and is signed with the key of the app list. GitHub's `releases/latest/download/update.signed` always gives the newest official
  release; a pre-release is never offered. `store/release.py` makes it. The address is set when building, `UPDATE_URL=...`; without it BetterPS5 doesn't look.
- **It looks** when the helper starts, once a day, and from Settings > About BetterPS5 > Updates. The menu asks by itself once per version and once more when it is downloaded, never over a game or an open page.
- **That question is a small window** (`page.box` in `Pages`), from Settings the same page is a full screen. The window leaves the home screen and its background alone: `backdrop` is only for full pages, the dark layer is our own `View` with 60% black.
  Panel `rgb(17,20,26)`, 250 ms in and 300 out, as Sony's windows. The window grows with the text, at most 600 letters of news (`release.py` checks that).
- **Loading it without a restart:** the helper writes `LOAD_FILE`, the starter closes the menu as for "Restart the home menu", stops the old store helper, lets go of its lock and starts the new file, which adds itself to the fresh menu.
  kstuff and the mounter stay as they are, so a newer one of those comes only after the next restart of the PS5.
- **A way back:** `trying` is written before a version starts and `works` after its menu ran for 3 minutes. With `trying` and no `works` at the next start, it is marked `failed`, people are told once, and the version before it starts.
- **Can't be repaired with an update:** `choose()` and `hand_over()` in the file people loaded first. Keep them small.
- **A message page only draws again when something calls `redraw`.** What its buttons return is ignored, unlike in a list. "Load it now" did nothing visible until the browser test showed it.
- **A note signed with another key** counts as "no new version", not as an error. A wrong or unreachable address is the error.
- **To try it without a release:** build 0.9 and a higher version with `UPDATE_URL=https://<PC>:8943/update.signed`, make the note with `release.py`'s `make()`, and serve both from the PC over https (any certificate works, the signature counts).
  To start another build without restarting the PS5 and without a crash being counted: end only "BetterPS5 Starter" and "BetterPS5 Store", then send the file to port 9021. The menu keeps running and the new starter only watches it.

## 16. Updates from an app's own GitHub page (built and tested on the PS5 2027-01-01)

- **Parts:** `store/pages.h` (which page belongs to which app, in `/data/BetterPS5/pages.json`), the installer (another app ID, going back), and in `look.js` everything from `github()` on plus `find`, `look`, `source` and `other` in `Shop`.
- **`fetch` in the menu checks who a server is, our helper can't.** Tried on 14.42: a server with a self-made certificate is refused ("self signed certificate"), `http://` to a PC at home works, `api.github.com` answers in 0.9 s.
  So the menu asks GitHub and hands the helper the address and GitHub's SHA-256. The helper only takes files from that very page and only installs what has that checksum. Don't move the asking into the helper.
- **GitHub allows 60 questions an hour without an account,** and 10 searches a minute. So there is one search per visit and none while someone types, and each page is looked at once a day, when the store opens.
- **Real pages (14 looked at):** every file had a checksum, 4 only had test versions, several had more than one .zip. So test versions count when there is nothing else, and `zips()` leaves out files for other systems before it asks which one it is.
- **Is it newer?** The checksum of the installed file says so, because not everyone counts up the version inside. For an app we didn't install ourselves only the version can tell, so the first time it can offer the version someone already has, or miss one.
- **Not shown:** an app with an ID like a real game's (PPSA0 to PPSA3), unless it is on our "left out" list. It could be a copied game.
- "My apps" has them after the apps of the store. The search treats every app the same, also those we don't offer ourselves (no list of exceptions).
- **To try it:** build with `PAGES_URL=https://<PC>:8943/`, set `GITHUB` in a copy of `look.js` to `http://<PC>:8944/` and answer both from the PC.
- **Tried on the PS5 (own test apps and a pretend GitHub, then the real GitHub):** search, typing a page, update, going back, another app ID, a download without an app, a damaged one, one with the wrong checksum, stopping. The app's files and saves stayed each time.
- **Found there:** going back did nothing for these apps (`/back` only knew our list), the old icon stayed after an update (the file's time is in its address now), and the last error stayed after choosing another page (`forget`).
- **A long list in Settings didn't scroll along** (Storage with more than 7 apps): we choose the next line ourselves, and then Sony's `ScrollView` stays where it is. `follow` scrolls it, and `focusable: false` keeps the list itself from being selected. Tested on the PS5 with 15 apps.

## 17. The test for other firmwares, and messages on the screen (on the PS5 2027-01-01)

- **Passed on 14.42 right after a restart:** all names found, kstuff, the mounter, the helper and the menu started one after another, 36 of 36 parts seen in 5 minutes, no crash.
- **Names put together at run time** (`selected0`, `position0`) are in none of Sony's files, so they can't be on the list in `starter/report.h`. The first run stopped because of them.
- **Never add the menu part twice to the same menu.** The test stops when `SHELLUI_READY_MARKER` is there, and leaves the note the starter uses to recognise a menu that already has BetterPS5.
- **A message on the screen shows four lines,** the rest is cut off with "...". So two things to say are two messages, 8 seconds apart.
- The line above a message and its picture come from `notify()` in nexHEN's `common/source/system.cpp`: now "BetterPS5" and `menu/logo.png`, which has to be written before the first message (`prepare()` in `starter/main.cpp`).
- **Never return from `main` after a message on the screen:** use `_exit`. Returning unloads Sony's notification library while its thread still runs, the program crashes, and the PS5 can keep it frozen, with our lock. Then "BetterPS5 is already running" until a restart, and killing it doesn't help.
  `atexit` is too late, the library is gone before that. Found in `/dev/klog`, which any loaded ELF can read: it has every crash with its registers and libraries. Three loads in a row ended well after the fix.
- **4.03 to 7.61 only looks** (`only_look` in `starter/report.h`): no kstuff, no menu, just the names and whether Sony built the menu the old way (`__haul_application`). Tried on 14.42 with a build that took it for an old one; never on a real old firmware.
- **BetterPS5 starts on 8.00 to 14.42** (`kLowest` and `kHighest` in `starter/guard.h`, also used for the update note). Where `tested()` is false it says once that it is untested (`/data/BetterPS5/untested.txt` keeps for which firmware). What `look.js` can't find stays Sony's and is in the log as "could not be replaced".

## 18. Payloads, and homebrew and payloads from USB (built 2027-01-01)

- **Settings > Store and Installing > Payloads** lists what is in `/data/BetterPS5/payloads` (added from USB), in Payload Manager's `payloads/repo` and `payloads/local`, and on connected USB drives. Cross opens one: Start, Stop, Delete, or Copy for one on a drive. All of it is in `store/payloads.h`, the menu only asks and shows.
- **The word "payload"** only shows there and in Install from USB. Everywhere else it stays away.
- **Not started:** kstuff, mounters, menu tools, loaders and BetterPS5 itself (`clashes`). It goes by the name, so a renamed file gets through. They can be deleted, and "Install everything" leaves them on the drive.
- **Running or not:** our helper starts a payload itself, so it knows the process, with its start time because numbers are used again. For those Payload Manager started, the name decides, without version: `ps5upload_v14.0.18.elf` runs as `ps5upload.elf`. "payload.elf" is what a loader calls everything, so that says nothing.
- **Stop** asks first and ends it after 3 seconds. What a payload changed in the PS5 stays until a restart, and the page says so.
- **Delete** takes Payload Manager's whole folder and its line in `autoload.txt` and `favorites.txt`, as Payload Manager does itself.
- **Install from USB** shows Game, Update, Add-on, Homebrew or Payload in its own column. ShadowMount+ finds and installs the `.pkg` files, our helper the `.zip` and `.elf` files in the same places. Nothing in a `.pkg` says that it is homebrew, so the ID and name decide, as in the tabs.
- A homebrew `.zip` needs a folder with `eboot.bin` and `sce_sys/param.json` in it, as in the store. Others aren't listed.
- No automatic start yet: later, with the Extras.
- **Tried on the PS5 the same day, without a restart:** a new `out/store.elf` can be sent alone (end the old helper first), with `look.js` as the quick-change file. All types were labelled right, "Install everything" did two apps and two payloads, Start, Stop, Delete and starting straight from USB worked. Deleting one of Payload Manager's was only tried on the PC.
- **Failed first:** a payload that had ended stayed in the PS5's list of programs, because our helper started it and never asked how it ended. Now it asks for each one it started. Asking for all at once would take away an answer the next start waits for.
