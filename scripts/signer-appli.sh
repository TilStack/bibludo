#!/usr/bin/env bash
# Signe l'AAB pour le Play Store avec la clé d'envoi, reçue des secrets du dépôt (jamais du dépôt lui-même).
# Usage : CLE_ENVOI=<fichier .jks en base64> CLE_ENVOI_MOT_DE_PASSE=<mot de passe> signer-appli.sh <non signé> <signé>
set -euo pipefail
source=$1 cible=$2 alias=bibludo

if [ -z "${CLE_ENVOI:-}" ] && [ -z "${CLE_ENVOI_MOT_DE_PASSE:-}" ]; then
  echo "::notice::Pas de clé d'envoi dans les secrets : l'AAB n'est pas signé."
  exit 0
fi
if [ -z "${CLE_ENVOI:-}" ] || [ -z "${CLE_ENVOI_MOT_DE_PASSE:-}" ]; then
  echo "::error::Il manque un des deux secrets, CLE_ENVOI ou CLE_ENVOI_MOT_DE_PASSE."
  exit 1
fi

cle=$(mktemp)
trap 'rm -f "$cle"' EXIT
if ! tr -d '[:space:]' <<< "$CLE_ENVOI" | base64 -d > "$cle" 2> /dev/null; then
  echo "::error::CLE_ENVOI n'est pas un fichier en base64."
  exit 1
fi

if ! jarsigner -keystore "$cle" -storepass:env CLE_ENVOI_MOT_DE_PASSE -sigalg SHA256withRSA -digestalg SHA-256 \
  -signedjar "$cible" "$source" "$alias" > /dev/null; then
  rm -f "$cible"
  echo "::error::Signature impossible : vérifie le mot de passe et l'alias « $alias » de la clé."
  exit 1
fi

# `jarsigner -verify` réussit aussi sur un fichier non signé : seul son texte fait foi.
LC_ALL=C jarsigner -J-Duser.language=en -verify "$cible" | grep -q "^jar verified" || { rm -f "$cible"; echo "::error::L'AAB signé ne passe pas la vérification."; exit 1; }
echo "::notice::AAB signé, prêt pour la Play Console."
