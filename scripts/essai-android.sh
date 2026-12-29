#!/usr/bin/env bash
# Installe l'APK d'essai sur un téléphone virtuel en mode avion, puis ouvre tous les jeux.
set -euo pipefail

outils="$ANDROID_HOME/cmdline-tools/latest/bin"
image="system-images;android-36;google_apis;x86_64"
paquet="me.tilstack.bibludo"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"

# GitHub réserve l'accélération matérielle à un groupe d'utilisateurs.
sudo chmod 666 /dev/kvm
"$outils/sdkmanager" --install "$image" emulator platform-tools < <(yes) > /dev/null
"$outils/avdmanager" create avd --force -n essai -k "$image" -d pixel_6 < <(echo no)
# En cas d'échec, montrer ce que dit l'émulateur.
trap '[ $? = 0 ] || { df -h /; adb devices; tail -25 emulateur.log; }' EXIT
emulator -accel-check || true
emulator -avd essai -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 3072 > emulateur.log 2>&1 &
timeout 240 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'

adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell cmd connectivity airplane-mode enable
adb shell am start -W -n "$paquet/.MainActivity"
sleep 8
mkdir -p captures
ecran() { adb exec-out screencap -p > "captures/$1.png"; }
ecran telephone-accueil

relier() { adb forward tcp:9222 "localabstract:webview_devtools_remote_$(adb shell pidof "$paquet" | tr -d '\r')"; }
devant() { adb shell dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity" || true; }
relier
echo "::notice::Moteur : $(curl -s localhost:9222/json/version | tr -d '\n')"

code=0
node scripts/essai-appli.mjs http://localhost:9222 captures | tee essai.log || code=1
while read -r ligne; do echo "::notice::$ligne"; done < <(grep -E "^SOUCI|^- |jeux ouverts|^Son " essai.log | head -8)

# Des parties complètes, filmées une par une (Android limite un film à trois minutes).
for jeu in quiz vrai-faux qui-a-dit memory ballons peche visee; do
  adb shell screenrecord --size 720x1600 --bit-rate 3000000 --time-limit 175 "/sdcard/$jeu.mp4" &
  film=$!
  node scripts/parties-appli.mjs http://localhost:9222 "$jeu" | tee partie.log || code=1
  while read -r ligne; do echo "::notice::$ligne"; done < partie.log
  adb shell pkill -INT screenrecord || true
  wait "$film" || true
  adb pull -q "/sdcard/$jeu.mp4" "captures/partie-$jeu.mp4" || true
done

# Le bouton Retour du téléphone : du jeu vers l'accueil, puis il range l'application.
page() { node scripts/essai-appli.mjs http://localhost:9222 --page "$1"; }
adb shell am force-stop "$paquet"
adb shell am start -W -n "$paquet/.MainActivity"; sleep 6
relier
page 'document.querySelector("a[href*=\"/jeux\"]").click()'; sleep 3
avant=$(page location.pathname)
adb shell input keyevent KEYCODE_BACK; sleep 3
apres=$(page location.pathname)
echo "::notice::Retour : $avant puis $apres"
[ "$avant" != "$apres" ] || code=1
adb shell input keyevent KEYCODE_BACK; sleep 3
echo "::notice::Retour depuis l'accueil : $(devant)"
if devant | grep -q "$paquet"; then code=1; fi
adb shell am start -W -n "$paquet/.MainActivity"; sleep 2

page 'location.assign("/fr/contact/")'; sleep 4
page 'document.querySelector("a[href*=\"wa.me\"]").click()'; sleep 4
echo "::notice::Lien WhatsApp : $(devant)"
ecran telephone-whatsapp

# Les données du joueur survivent à une fermeture brutale, à un cache vidé et à une mise à jour.
rouvrir() { adb shell am start -W -n "$paquet/.MainActivity"; sleep 6; relier; }
verifier() {
  local garde; garde=$(page 'localStorage.getItem("bibludo.quiz.records")+localStorage.getItem("bibludo.reglages")')
  echo "::notice::Données après $1 : $garde"
  [[ "$garde" == *'{"0":150}'* && "$garde" == *'"theme":"sombre"'* ]] || code=1
}
rouvrir
page 'location.assign("/fr/reglages/")'; sleep 4
page '[...document.querySelectorAll("button")].find((b) => b.innerText.trim() === "Sombre").click()'; sleep 1
adb shell am force-stop "$paquet"
rouvrir
verifier "fermeture brutale, une seconde après un réglage"
page 'localStorage.clear()'; sleep 8
adb shell am force-stop "$paquet"
rouvrir
verifier "cache vidé"
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
rouvrir
verifier "mise à jour"
ecran telephone-reouvert
exit "$code"
