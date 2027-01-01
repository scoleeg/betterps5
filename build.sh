#!/bin/bash
# Builds out/betterps5.elf, out/betterps5-test.elf (for people on other firmwares, see docs/testing.md) and out/crash-test.elf. Needs .tools (see .tools/env.sh) and
# third_party/nexHEN, a checkout of nexHEN's nightly b9a7299 with its submodules.
# The store looks at LIST_URL for a newer list (store/update_list.py signs it), and at UPDATE_URL for the signed note of a
# newer BetterPS5 (store/release.py makes it). Both are our own GitHub page. Set to nothing (LIST_URL= ), it doesn't look.
# PAGES_URL=https://.../ is where apps' own pages are, GitHub unless you try something.
# AS_VERSION=1.0 builds it as another version, to try an update.
set -e
page=scoleeg/betterps5
LIST_URL=${LIST_URL-https://raw.githubusercontent.com/$page/main/store/list.signed}
UPDATE_URL=${UPDATE_URL-https://github.com/$page/releases/latest/download/update.signed}
cd "$(dirname "$0")"; here=$PWD; . .tools/env.sh; export PLATFORM=PS5
hen=$here/third_party/nexHEN; deps=$hen/assets/deps; lib=$hen/output/PS5/lib; obj=$here/out/obj
# Error messages in the libraries hold the paths of the PC they were built on. Same length, so nothing moves.
scrub() { for one in "$here" "$HOME"; do LC_ALL=C sed -i "s|$one|$(printf %${#one}s | tr ' ' _)|g" "$1"; done; }  # no folder names of this PC in the files
get() { # file, sha256, address
  [ -f "third_party/$1" ] || curl -fsSL -o "third_party/$1" "$3"
  echo "$2  third_party/$1" | sha256sum -c --quiet
}
get kstuff-14xx.elf 4774ca67f714d2ea2e26b7cd24f59ea949ecf51ecd3545908e84b903046df002 https://github.com/EchoStretch/kstuff-ng/releases/download/v1.06/kstuff-14xx.elf
# 1.06 crashes at start for many people on 13.60 and below.
get kstuff-13xx.elf 9eaf97eb17fe570ae8d30d553ff4b980252304ee06826070a5c565245e20bdcf https://github.com/EchoStretch/kstuff-ng/releases/download/v1.05/kstuff.elf
get shadowmountplus.elf ae28a25402ffa3d11edf0de835aab052d2514ac7b1a4b0a50c38ddb853b5986e https://github.com/drakmor/ShadowMountPlus/releases/download/1.17beta13b/shadowmountplus.elf
get miniz-3.0.2.zip ada38db0b703a56d3dd6d57bf84a9c5d664921d870d8fea4db153979fb5332c5 https://github.com/richgel999/miniz/releases/download/3.0.2/miniz-3.0.2.zip
mkdir -p third_party/tweetnacl
get tweetnacl/tweetnacl.c 02e65bc3013ff2168983365e55906bc783c4c7e0a60d8100f17bb303a17175c4 https://tweetnacl.cr.yp.to/20140427/tweetnacl.c
get tweetnacl/tweetnacl.h 43f29ad721d9927b747b0100ab4160c119e7bb180c7c98a66e4bf79d31244287 https://tweetnacl.cr.yp.to/20140427/tweetnacl.h
unzip -qo third_party/miniz-3.0.2.zip miniz.c miniz.h LICENSE -d third_party/miniz
sed -i 's,^/\*#define MINIZ_NO_TIME \*/$,#define MINIZ_NO_TIME // its date code is not safe in several threads,' third_party/miniz/miniz.h; grep -q '^#define MINIZ_NO_TIME' third_party/miniz/miniz.h

git -C "$hen" checkout -q -- source
git -C "$hen" apply "$here/menu/nexhen.patch"
cp menu/home.js menu/look.js "$hen/source/shellui/folders/scripts/"; cp menu/tabs.h "$hen/source/shellui/folders/headers/"
rm -rf out; mkdir -p "$obj"
g++ -std=c++20 -Wall -Wextra -Werror starter/guard_test.cpp -o "$obj/guard_test" && "$obj/guard_test"
g++ -std=c++20 -Wall -Wextra -Werror starter/report_test.cpp -o "$obj/report_test" && "$obj/report_test" menu/look.js
g++ -std=c++20 -Wall -Wextra -Werror -I"$deps/json" menu/tabs_test.cpp -o "$obj/tabs_test" && "$obj/tabs_test"
gcc -O1 -w -c third_party/miniz/miniz.c -o "$obj/miniz_pc.o" 2> /dev/null
gcc -O1 -w -c third_party/tweetnacl/tweetnacl.c -o "$obj/tweetnacl_pc.o"
g++ -std=c++20 -Wall -Wextra -Werror -fsanitize=address,undefined -isystem third_party/miniz -isystem third_party/tweetnacl -isystem "$deps/json" store/store_test.cpp "$obj/miniz_pc.o" "$obj/tweetnacl_pc.o" -o "$obj/store_test" -lpthread && "$obj/store_test" & test=$!  # the slowest one, so the rest goes on
python3 -I store/update_list.py --test; python3 -I store/release.py --test
node menu/home_test.js; node menu/look_test.js
make -s -j8 -C "$hen/source/common" all > "$obj/common.log" 2>&1 || { tail -30 "$obj/common.log"; exit 1; }
make -s -j8 -C "$hen/source/shellui" all > "$obj/shellui.log" 2>&1 || { tail -30 "$obj/shellui.log"; exit 1; }

wait $test

pack() { xz --stdout --check=crc32 --x86 --lzma2=preset=9e,dict=4MiB "third_party/$1" > "$obj/$2"; }
pack kstuff-14xx.elf kstuff_xz & pack kstuff-13xx.elf kstuff13_xz & pack shadowmountplus.elf shadowmount_xz & wait
cp "$hen/output/PS5/bin/shellui.elf" "$obj/shellui_elf"; cp menu/icon.png "$obj/icon_png"; cp menu/logo.png "$obj/logo_png"; cp menu/shade.png "$obj/shade_png"; for f in menu/light-*.png; do c=${f#menu/light-}; cp "$f" "$obj/light_${c%.png}_png"; done; cp menu/beam.png "$obj/beam_png"; cp store/apps.json "$obj/apps_json"; scrub "$obj/shellui_elf"
cd "$obj"
for f in kstuff_xz kstuff13_xz shadowmount_xz shellui_elf icon_png logo_png shade_png light_*_png beam_png apps_json; do objcopy -I binary -O elf64-x86-64 -B i386:x86-64 $f $f.o; done

xz=$deps/xz-embedded; xz_inc="-I$xz/linux/include/linux -I$xz/linux/lib/xz -I$xz/userspace"
for f in xz_crc32 xz_dec_stream xz_dec_lzma2 xz_dec_bcj; do
  "$PS5_PAYLOAD_SDK/bin/prospero-clang" -Oz -std=c11 -DXZ_DEC_SINGLE -DXZ_DEC_X86 $xz_inc -c "$xz/linux/lib/xz/$f.c" -o $f.o
done
"$PS5_PAYLOAD_SDK/bin/prospero-clang" -Oz -w -ffunction-sections -c "$here/third_party/miniz/miniz.c" -o miniz.o 2> /dev/null
"$PS5_PAYLOAD_SDK/bin/prospero-clang" -Oz -w -ffunction-sections -c "$here/third_party/tweetnacl/tweetnacl.c" -o tweetnacl.o
wrap=$(printf 'include %s/tools/deps.mk\nprint:\n\t@echo '"'"'$(KERNEL_RW_WRAP)'"'"'\n' "$hen" | make -s -f - print)
link() { # source, output, extra objects
  "$PS5_PAYLOAD_SDK/bin/prospero-clang++" -Oz -Wall -Werror -std=c++2b -fno-exceptions -fno-rtti -ffunction-sections -fdata-sections \
    -DXZ_DEC_SINGLE -DXZ_DEC_X86 -DKSTUFF_SIZE=$(stat -c %s "$here/third_party/kstuff-14xx.elf") -DKSTUFF13_SIZE=$(stat -c %s "$here/third_party/kstuff-13xx.elf") -DSHADOWMOUNT_SIZE=$(stat -c %s "$here/third_party/shadowmountplus.elf") -DSTORE_SIZE=$(stat -c %s "$here/out/store.elf" 2> /dev/null || echo 0) \
    -DVERSION="\"${AS_VERSION:-$(cat "$here/VERSION")}\"" -DLIST_URL="\"$LIST_URL\"" -DUPDATE_URL="\"$UPDATE_URL\"" -DPAGES_URL="\"${PAGES_URL:-https://github.com/}\"" -I"$here/starter" -I"$here/store" -isystem "$here/third_party/miniz" -isystem "$here/third_party/tweetnacl" -I"$hen/source/common/headers" -I"$hen/source/bootstrapper/headers" $xz_inc \
    -I"$deps/elfldr-nxg/headers" -I"$deps/NineS/headers" -I"$deps/lib-ptrace/headers" -I"$deps/json" -I"$deps/tinyxml2" \
    "$here/$1" "${@:3}" -o "$here/out/$2" -Wl,--gc-sections "$lib/libcommon.a" "$lib/libptrace.a" \
    -lkernel_sys -lSceNotification -lSceSystemService -lSceSysCore -lSceUserService $wrap
  "$PS5_PAYLOAD_SDK/bin/prospero-strip" --strip-unneeded --strip-debug "$here/out/$2"; scrub "$here/out/$2"
}
link store/helper.cpp store.elf miniz.o tweetnacl.o apps_json.o -lSceSysmodule -lpthread
xz --stdout --check=crc32 --x86 --lzma2=preset=9e,dict=4MiB "$here/out/store.elf" > store_xz
objcopy -I binary -O elf64-x86-64 -B i386:x86-64 store_xz store_xz.o
parts="miniz.o tweetnacl.o kstuff_xz.o kstuff13_xz.o shadowmount_xz.o store_xz.o shellui_elf.o icon_png.o logo_png.o shade_png.o $(echo light_*_png.o) beam_png.o xz_crc32.o xz_dec_stream.o xz_dec_lzma2.o xz_dec_bcj.o -lpthread"
link starter/main.cpp betterps5.elf $parts & a=$!
link starter/tester.cpp betterps5-test.elf $parts -Wno-unused-function & c=$!
link starter/crash_test.cpp crash-test.elf & b=$!
wait $a; wait $b; wait $c
cd "$here"
if grep -aqF "$here" out/*.elf out/obj/shellui_elf; then echo "a file still contains paths of this PC"; exit 1; fi
ls -l out/*.elf; sha256sum out/*.elf
