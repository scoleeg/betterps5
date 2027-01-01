<p align="center">
  <img src="brand/banner.png" alt="BetterPS5: everything your jailbroken PS5 needs, in one file">
</p>

<p align="center">
  <a href="https://betterps5.com">Website</a> ·
  <a href="https://betterps5.com/install">Install</a> ·
  <a href="https://betterps5.com/guides">Guides</a> ·
  <a href="https://betterps5.com/testing">Help test</a> ·
  <a href="#credits">Credits</a>
</p>

> [!WARNING]
> BetterPS5 was only tested on system software **14.42**. It also starts on older versions from 8.00 up, but use it there at your own risk. Below 8.00 it doesn't work yet; that is planned for a later version.
>
> Do you have another version? [Help us test it](https://betterps5.com/testing).

BetterPS5 is a free, open-source project that makes a jailbroken PS5 feel as seamless as possible.

Normally you load different payloads, look for homebrew on GitHub, check for updates by hand, install packages, and find everything mixed together on the home screen. BetterPS5 brings all of that together in the PS5's own menu, and it looks and behaves like the rest of the system.

## What it does

<p align="center">
  <img src="brand/features.png" alt="Every app in its own tab, a store in the menu, one-click updates, updates from GitHub, go back a version, install from USB, all in one file, updates itself, survives rest mode">
</p>

**Home screen**
- **Native:** built into the existing PS5 interface, with the same design, navigation and animations.
- **Sorted:** Games, Homebrew, Media and Emulators each have their own tab and library. You can move or hide any app.

**Apps**
- **Store:** browse, download, install and open homebrew from the home menu.
- **Updates:** update all your store apps at once.
- **Updates from GitHub:** connect an app to its developer's GitHub page and get updates, [even if it isn't in the store](https://betterps5.com/guides#other-apps).
- **Go back a version:** if an update breaks something, return to the older one, when it is available.
- **Install from USB:** install games and homebrew (`.pkg` and `.zip`) and add payloads (`.elf`), one by one or all at once.
- **Payloads:** start, stop and delete the ones on your PS5 or a USB drive.

**System**
- **All in one file:** kstuff-ng, ShadowMount+, the menu and the store are in a single ELF.
- **Updates itself:** downloads and starts new versions of BetterPS5 on the console.
- **Performance overlay:** FPS, lowest FPS, CPU temperature, memory and fan speed while you play.
- **Rest mode:** everything comes back by itself when you wake the PS5.

There is more in it, such as storage, backup and background colours. The [guides](https://betterps5.com/guides) explain all of it.

## Install

You need a PS5 that is **already jailbroken**. BetterPS5 doesn't do that part.

> [!IMPORTANT]
> BetterPS5 already contains kstuff-ng and ShadowMount+, so don't load those separately. Don't load another menu tool next to it either, such as nexHEN, ZhiThemes, etaHEN or onionHEN.

1. Download `betterps5.elf` from the [latest release](https://github.com/scoleeg/betterps5/releases/latest).
2. Restart and jailbreak your PS5, the way you always do.
3. Close any open game or app, and load the file, for example with [Payload Manager](https://github.com/itsPLK/ps5-payload-manager).
4. Wait for the message "BetterPS5 is ready".

The [install page](https://betterps5.com/install) has every step, and a list of what it loads.

**To remove it,** restart the PS5 and the normal menu is back. If it starts automatically, take it out of your autoload list first.

## Questions

**Does it come with games?** Only free ones. For emulators and fan-made ports you need your own copies.

**Do I have to load it again?** Not after rest mode. After a full restart you jailbreak and load it again. Your apps, tabs and settings are still there.

**Something went wrong.** [Look up the message](https://betterps5.com/guides#problems), or [save the logs](https://betterps5.com/guides#report) and [report it here](https://github.com/scoleeg/betterps5/issues).

**Did you make an app in the store?** If you want it changed or removed, [ask here](https://github.com/scoleeg/betterps5/issues).

## Build it yourself

This needs Linux and some setup.

1. Install `gcc`, `g++`, `make`, `node`, `python3`, `curl`, `unzip`, `xz` and LLVM 21 with `clang` and `lld`.
2. Build and install the [PS5 payload SDK](https://github.com/ps-payload-dev/sdk-nxg), including its C++ library.
3. Get the nexHEN version that BetterPS5 is built on:

   ```sh
   git clone https://github.com/ItsJokerZz/nexHEN third_party/nexHEN
   git -C third_party/nexHEN checkout b9a7299
   git -C third_party/nexHEN submodule update --init --recursive
   ```

4. Make the file `.tools/env.sh`, with your own paths:

   ```sh
   export PATH=/usr/lib/llvm-21/bin:$PATH
   export LLVM_CONFIG=/usr/lib/llvm-21/bin/llvm-config
   export PS5_PAYLOAD_SDK=/path/to/the/sdk
   ```

5. Run `./build.sh`. It downloads the other parts, checks them, runs the tests and makes `out/betterps5.elf`, and the test file `out/firmware-test.elf`.

`build.sh` undoes any changes you made inside `third_party/nexHEN/source`.

| Folder | What is in it |
|---|---|
| `starter/` | Starts everything in the right order, and watches the menu for crashes |
| `menu/` | The home screen, the store's pages and Settings |
| `store/` | Downloads, installing, backup, and the list of apps |
| `docs/` | How the PS5 menu works and what we tried. Read `docs/menu.md` before you change the menu |
| `brand/` | Logo, icons and banner |

## Credits

BetterPS5 wouldn't have been possible without the work of these developers:

- **ItsJokerZz** – [nexHEN](https://github.com/ItsJokerZz/nexHEN)
- **itsRealZhi** – [ZhiThemes](https://github.com/itsRealZhi/ZhiThemes)
- **Aniketos** – AniketosHEN
- **EchoStretch and contributors** – [kstuff-ng](https://github.com/EchoStretch/kstuff-ng)
- **drakmor** – [ShadowMount+](https://github.com/drakmor/ShadowMountPlus)
- **darkxex and BlackBearRevived** – [PS5 Homebrew Catalog](https://github.com/darkxex/ps5-homebrew-catalog)
- The developers of [miniz](https://github.com/richgel999/miniz) and [TweetNaCl](https://tweetnacl.cr.yp.to)

And a huge thanks to everyone who makes homebrew for the PS5 and contributes to the scene. Every app in the store is credited to its own developer.

## License

GPL, version 3 or later. See [LICENSE](LICENSE), and [docs/licences.md](docs/licences.md) for everything that is inside `betterps5.elf`.

BetterPS5 is a free, unofficial fan project. It isn't made or approved by the maker of the PS5, or by the authors above. All trademarks belong to their owners.
