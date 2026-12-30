# Dictionnaires de « Pierres vivantes »

Chaque fichier `<langue>.txt` est fabriqué par `node outils/dictionnaires.ts <dossier>`, à partir des sources
ci-dessous, enregistrées dans ce dossier sous le nom indiqué. Mots de 2 à 8 lettres, sans accents.

| Fichier | Source | Licence |
| --- | --- | --- |
| `fr.txt`, `en.txt`, `de.txt`, `es.txt` | https://github.com/lorenbrichter/Words (dossier `Words/`) | CC0 1.0, domaine public |
| `it.txt` | https://github.com/napolux/paroleitaliane (`660000_parole_italiane.txt`) | MIT, voir plus bas |
| `zh.txt` | https://github.com/fxsjy/jieba (`jieba/dict.txt`) | MIT, voir plus bas |
| `ru.txt` | https://github.com/danakt/russian-words (`russian.txt`, à convertir de windows-1251 en UTF-8) | MIT, voir plus bas |
| `frequences-ru.txt` | https://github.com/hermitdave/FrequencyWords, `content/2018/ru/ru_full.txt` : garde les formes russes courantes | CC BY-SA 4.0 |
| `ar.txt`, `he.txt` | idem, `content/2018/ar/ar_full.txt` et `he/he_full.txt` : mots vus au moins 50 fois | CC BY-SA 4.0 |
| `bible-fr.txt` | https://github.com/BibleNLP/ebible, `corpus/fra-fraLSG.txt` : Louis Segond 1910 | Domaine public |
| `bible-en.txt` | idem, `eng-engkjvcpb.txt` : King James | Domaine public |
| `bible-de.txt` | idem, `deu-deu1912.txt` : Luther 1912 | Domaine public |
| `bible-es.txt` | idem, `spa-spaRV1909.txt` : Reina-Valera 1909 | Domaine public |
| `bible-it.txt` | idem, `ita-ita1927.txt` : Riveduta 1927 | Domaine public |
| `bible-ru.txt` | idem, `rus-russyn.txt` : Bible synodale | Domaine public |
| `bible-ar.txt` | idem, `arb-arb_vd.txt` : Smith et Van Dyck | Domaine public |
| `bible-he.txt` | idem, `heb-heb.txt` : texte massorétique et Nouveau Testament de Delitzsch | Domaine public |
| `bible-zh.xml` | https://github.com/Beblia/Holy-Bible-XML-Format, `ChineseSimplifiedBible.xml` : 和合本 | Sert seulement à compter les mots |

## Licence CC BY-SA 4.0

Les fichiers `ru.txt`, `ar.txt` et `he.txt` de ce dossier viennent en partie de FrequencyWords, © Hermit Dave, d'après
OpenSubtitles. Ils sont modifiés (triés, filtrés, réunis aux mots de la Bible) et partagés sous la même licence :
https://creativecommons.org/licenses/by-sa/4.0/

## Licence MIT

Copyright (c) 2016 - 2027 Francesco Napoletano (paroleitaliane)
Copyright (c) 2013 Sun Junyi (jieba)
Copyright (c) 2020 Danakt Frost (russian-words)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
