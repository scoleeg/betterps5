# Testing BetterPS5 on another firmware

For people on 8.00 to 14.42 who want to help. `betterps5-test.elf` checks whether BetterPS5 works on your PS5 and writes a report.

**On 4.03 to 7.61** the test only looks. It reads Sony's menu files, starts nothing, changes nothing in the menu and is done in under a minute. BetterPS5 doesn't work there yet, and your report shows what is missing. You only need steps 1 and 5 below.

## Before you start

- Your PS5 is already jailbroken and can load ELF files.
- Restart it, and load nothing else first: no nexHEN, etaHEN, ZhiThemes or other menu tools.
- Connect a USB drive (FAT32 or exFAT). The report goes there.
- Close every game and app, and wait a minute on the home screen. Don't run the test during a download or an install.
- Back up the saves you care about.

## What can go wrong

You run it at your own risk. The test deletes no games, saves or settings, but:

- **The PS5 can crash.** That is like pulling the plug: what wasn't saved is lost, and something being written at that moment can be damaged.
- **The menu is the real one.** An app you delete in it during the test is really gone. The four tasks don't ask for that.

## The test, about 7 minutes

1. Load `betterps5-test.elf`.
2. It looks first whether everything we need is in your menu, and writes down what is missing.
3. Then it starts kstuff and ShadowMountPlus if they aren't running, and our store helper, and then adds BetterPS5 to the menu, once.
4. Messages on the screen ask you to do four things. Do them, and note what looks wrong.
5. At the end it says the report is on your USB drive.

A restart brings back the normal menu. Left on the PS5: the folder `/data/BetterPS5`, and ShadowMountPlus' settings in `/data/shadowmount` if there were none.

**If the PS5 crashes:** restart it, connect the USB drive and load the test once more. It then only saves the report of the crash. It tries again the time after that.

## Sending it

Send `BetterPS5-test-report.txt` with your answers to the questions at its end. It has your firmware, console model and what worked. It has no account name, serial number or IP address, and none of your games. The test sends nothing itself. If you ran it more than once, all runs are in the report.

The logs in `/data/BetterPS5/logs` stay on your PS5 and aren't part of the report. They can have the names of your games and apps, so look through them before you give them to anyone.
