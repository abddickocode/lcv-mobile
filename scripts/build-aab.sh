#!/bin/bash
# Genere l'AAB signe de Le Coin Ventes SANS ouvrir Android Studio.
# Usage : cd ~/Desktop/lecoinventes/mobile && bash scripts/build-aab.sh
set -e
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
SDK="$HOME/Library/Android/sdk"
JBR="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
KEYS="$ROOT/keys"
JKS="$KEYS/lcv-upload.jks"
ALIAS="lcv-upload"
PROPS="$ROOT/android/keystore.properties"

say() { printf '\n== %s\n' "$1"; }
die() { printf '\nERREUR : %s\n' "$1" >&2; exit 1; }

say "1/6 Verifications"
[ -x "$JBR/bin/java" ] || die "Java d'Android Studio introuvable ($JBR). Installez Android Studio dans /Applications."
export JAVA_HOME="$JBR"
export PATH="$JAVA_HOME/bin:$PATH"
java -version 2>&1 | head -1
FREE_KB=$(df -k / | awk 'NR==2{print $4}')
if [ "$FREE_KB" -lt 10000000 ]; then
  die "Moins de 10 Go libres sur le disque. Liberez de l'espace puis relancez."
fi
echo "Espace libre : $((FREE_KB / 1024 / 1024)) Go"
if [ ! -s "$ROOT/android/app/google-services.json" ]; then
  echo
  echo "ATTENTION : android/app/google-services.json est absent."
  echo "L'AAB sera construit, mais les notifications PUSH ne fonctionneront pas."
  printf "Continuer quand meme ? (o/N) "
  read -r REP
  [ "$REP" = "o" ] || [ "$REP" = "O" ] || die "Arret. Ajoutez google-services.json (Firebase) puis relancez."
fi

say "2/6 SDK Android et licences"
mkdir -p "$SDK"
printf 'sdk.dir=%s\n' "$SDK" > "$ROOT/android/local.properties"
SM="$(ls "$SDK"/cmdline-tools/*/bin/sdkmanager 2>/dev/null | head -1 || true)"
if [ -z "$SM" ]; then
  echo "Outils en ligne de commande absents : telechargement."
  TMPZ="/tmp/lcv-cmdline-tools.zip"
  curl -fL -o "$TMPZ" "https://dl.google.com/android/repository/commandlinetools-mac-11076708_latest.zip" \
    || die "Telechargement impossible. Verifiez la connexion internet."
  rm -rf /tmp/lcv-cmdtools && mkdir -p /tmp/lcv-cmdtools
  unzip -q "$TMPZ" -d /tmp/lcv-cmdtools
  mkdir -p "$SDK/cmdline-tools"
  rm -rf "$SDK/cmdline-tools/latest"
  mv /tmp/lcv-cmdtools/cmdline-tools "$SDK/cmdline-tools/latest"
  SM="$SDK/cmdline-tools/latest/bin/sdkmanager"
fi
echo "sdkmanager : $SM"
echo "Acceptation des licences : 1 a 2 minutes SANS AFFICHAGE, ne tapez rien et ne faites pas Ctrl+Z."
yes | "$SM" --sdk_root="$SDK" --licenses > /tmp/lcv-licenses.log 2>&1 || true
tail -3 /tmp/lcv-licenses.log
echo "Licences traitees. Gradle telechargera lui-meme la plateforme et les build-tools necessaires."

say "3/6 Cle de signature"
mkdir -p "$KEYS"
read_pw() {
  local p1 p2
  while true; do
    printf "%s" "$1" >&2; read -r -s p1; echo >&2
    [ ${#p1} -ge 8 ] || { echo "8 caracteres minimum." >&2; continue; }
    case "$p1" in *\\*) echo "Evitez le caractere antislash." >&2; continue;; esac
    printf "Confirmez : " >&2; read -r -s p2; echo >&2
    [ "$p1" = "$p2" ] && break
    echo "Les deux saisies different." >&2
  done
  printf '%s' "$p1"
}
if [ ! -f "$JKS" ]; then
  echo "Aucune cle trouvee : creation de $JKS"
  echo "Choisissez un mot de passe (il sert pour le keystore et la cle). NOTEZ-LE dans un endroit sur."
  PW="$(read_pw 'Mot de passe de la cle : ')"
  LCV_PW="$PW" keytool -genkeypair -storetype PKCS12 -keystore "$JKS" -alias "$ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Le Coin Ventes, O=Le Coin Ventes, C=GA" \
    -storepass:env LCV_PW -keypass:env LCV_PW
  printf 'storeFile=%s\nstorePassword=%s\nkeyAlias=%s\nkeyPassword=%s\n' "$JKS" "$PW" "$ALIAS" "$PW" > "$PROPS"
  chmod 600 "$PROPS"
  unset PW LCV_PW
elif [ ! -f "$PROPS" ]; then
  echo "Cle existante trouvee, saisissez son mot de passe."
  PW="$(read_pw 'Mot de passe de la cle : ')"
  LCV_PW="$PW" keytool -list -keystore "$JKS" -storepass:env LCV_PW > /dev/null 2>&1 \
    || die "Mot de passe incorrect pour $JKS"
  printf 'storeFile=%s\nstorePassword=%s\nkeyAlias=%s\nkeyPassword=%s\n' "$JKS" "$PW" "$ALIAS" "$PW" > "$PROPS"
  chmod 600 "$PROPS"
  unset PW LCV_PW
else
  echo "Cle et keystore.properties deja presents."
fi

say "4/6 Construction de l'AAB (5 a 15 minutes la premiere fois)"
cd "$ROOT/android"
chmod +x ./gradlew
./gradlew --no-daemon bundleRelease

say "5/6 Recuperation du fichier"
AAB="$ROOT/android/app/build/outputs/bundle/release/app-release.aab"
[ -f "$AAB" ] || die "AAB introuvable apres la construction."
mkdir -p "$ROOT/dist"
OUT="$ROOT/dist/LeCoinVentes-1.0-1.aab"
cp "$AAB" "$OUT"
ls -lh "$OUT"

say "6/6 Verification de la signature"
if [ -x "$JAVA_HOME/bin/jarsigner" ]; then
  jarsigner -verify "$OUT" | head -3
fi

echo
echo "TERMINE. Fichier a envoyer a Google Play : $OUT"
echo "SAUVEGARDEZ le dossier $KEYS et le mot de passe (cle de signature : impossible a recreer)."
open -R "$OUT" 2>/dev/null || true
