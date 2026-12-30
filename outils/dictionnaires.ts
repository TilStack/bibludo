/**
 * Fabrique les dictionnaires de « Pierres vivantes » : `node outils/dictionnaires.ts <dossier des sources> [langues]`.
 * Les sources, leurs licences et les noms de fichiers attendus sont dans `public/mots/SOURCES.md`.
 *
 * Un mot entre s'il est dans la liste de sa langue, ou dans la Bible de sa langue : les noms comme
 * David ou Jéricho sont donc admis. Le format du fichier est lu par `lireDictionnaire`, dans `lib/pierres.ts`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { CODES, type Langue } from "../lib/langues.ts";
import { ALPHABETS, enLettres } from "../lib/mots-meles.ts";
import { type Frequence, LONGUEUR_MAXIMUM, SACS } from "../lib/pierres.ts";

type Alphabetique = Exclude<Langue, "zh">;

const dossier = process.argv[2];
if (!dossier) throw new Error("Indique le dossier des sources.");
const lire = (nom: string) => readFileSync(`${dossier}/${nom}`, "utf8");

/** Fois où un mot absent de la liste doit paraître dans la Bible : les coquilles restent dehors. */
const FOIS_NOM = 3;
const FOIS_MOT = 5;
/** En arabe et en hébreu, un même mot prend beaucoup de formes, chacune plus rare. */
const FOIS_FORME = 2;

/** Les listes contiennent des sigles : les mots de deux lettres sont choisis à la main. */
const DEUX_LETTRES: Partial<Record<Alphabetique, string>> = {
  fr: "AH AI AN AS AU AY BA BE BI BU CA CE CI DA DE DO DU EH EN ES ET EU EX FA FI GO HA HE HI HO IF IL IN JE KA LA LE LI LU MA ME MI MU NA NE NI NO NU OC OH OM ON OR OS OU PI PU QI RA RE RI RU SA SE SI SU TA TE TO TU UN US UT VA VE VS VU WU XI UR",
  de: "AB AH AM AN AS AU DA DU EH EI ER ES HA HE HO IM IN JA JE NU OB OH OL PI SO TU UM UR UT WO ZU OG",
  ru: "АД АЗ АС АХ БЫ ВО ВЫ ДА ДО ЕЕ ЕЖ ЕЙ ЕЛ ЕМ ЖЕ ЗА ИЗ ИЛ ИМ ИХ КО ЛИ ЛЯ МИ МЫ НА НЕ НИ НО НУ ОБ ОН ОР ОХ ПО РЕ СИ СО ТА ТЕ ТО ТЫ УЖ УМ УС УХ ФА ЩИ ЮГ ЮН ЮС ЯД ЯК ЯМ ЯР",
  ar: "من في عن لا ما لم لن قد هو هي ان ام او اي يد دم اب اخ اذ كل كم بل لو كي مع هل هم هن رب حق حي سر شر بر جو حب حد خط خل دب در ذو ذي سم سن صف ضد طب ظل عم غد فم فن قط قل قم كف لب مر مس نم يم جد جب حج حر خد رد شك عش غش لك له به بك بي لي نص ثم",
  he: "אב אם אח אל את אש אז אך אף אי בא בה בו בי בן בר בת גב גג גם גן גר גל גז דב דג דל דם דף די דק הם הן הר הד הס זה זו זר זז חג חי חן חם חל חק חד טל טף טס יד ים יש כי כל כן כד כף כך כה לא לב לו לה לי לך לח מה מי מן מס מר מת נא נד נר נס נח נע סל סם סף סד סב עד עז עט על עם עץ עב עף פה פר פז פן פת פח צא צב צד צו צל צר צם קו קל קם קר קש קן קץ רב רד רע רק רץ רך רם רז שב שד שה שם שן שר שש של שק שי תא תל תם תן תה תו תג תף",
  it: "AD AH AI AL CE CI CO DA DI DO ED EH FA FU GO HA HE HO IL IN IO LA LE LI LO MA ME MI NE NI NO OD OH OR RE SA SE SI SO SU TE TI TU UH UN VA VE VI VO UR",
};

/** Ce site est familial : ces mots sont refusés, et l'agneau ne les pose jamais. */
const REFUSES: Record<Langue, RegExp> = {
  fr: /^(BITES?|CHIE.*|CHIA.*|CHIO.*|CHIURES?|COCUE?S?|CONNE?S?|CONN?ARDS?|CONNASSES?|CONS?|COUILL.*|CULS?|ENCUL.*|MERD.*|EMMERD.*|DEMERD.*|NAZIE?S?|NEGR.*|NIQU.*|PEDES?|PENIS|PINES?|PISS.*|PORNO?S?|PUT(E|ES|AIN|AINS)|SALOP.*|SEXYS?|SODOMI.*|BRANL.*|GOUINES?|NICHONS?|FOUTRES?|PUTASS.*|TARLOUZ.*|TAPETTES?|VIOL(E|ES|ER|A|AI|EUR|EURS|EE|EES|ENT)?|BAIS(E|ES|ER|EE|EES|A|AI|ENT|EUR|EURS)|BORDELS?|PROXOS?|PUBIS|VULVES?|VAGINS?|ANUS|CLITO.*|ORGASM.*|LEVRETTES?|FELL?ATION.*|SPERMES?|GODES?|BOUGNOUL.*|YOUPIN.*|BICOTS?|PROSTITU.*|FORNIQU.*)$/,
  en: /^(ANUS.*|ANAL.*|ARSE.*|ASS|ASSES|ASSHOLE.*|BASTARD.*|BITCH.*|BOLLOCK.*|BOOB.*|BUGGER.*|COCKS?|COCKSUCK.*|CRAP.*|CUM|CUMS|CUNT.*|DARK(Y|EY|IE|IES|IEYS?)|DICK.*|DILDO.*|DYKE.*|FAGS?|FAGGOT.*|FART.*|.*FUCK.*|GOOK.*|HOOKERS?|HORNY|JIZZ.*|KIKES?|KYKES?|NAZI.*|NIGG.*|NEGRO.*|ORGASM.*|PENIS.*|PISS.*|PORN.*|PUBIC|PUSS(Y|IES)|QUEER.*|RAP(E|ED|ES|IST|ISTS|ING)|RECTUM.*|SCROT.*|SEX.*|.*SHIT.*|SLUT.*|SPERM.*|SPICK?S?|TITS?|TITT.*|TURDS?|TWATS?|VAGINA.*|VULVA.*|WANK.*|WHOR.*|WOGS?|WOPS?|CHINKS?|COONS?|SODOM.*|CLIT.*|SEMEN|HARLOTS?|FORNIC.*|PAKIS?|YIDS?|POOFS?|TRANN.*|DAGOS?|LESBO.*|SHAG.*|MUFFDIV.*|DAMMIT|GODDAM.*)$/,
  de: /^(.*ARSCH.*|.*FICK.*|.*FOTZE.*|HUREN?.*|.*HURER.*|HURT|KACK.*|NUTTE.*|.*SCHEIS.*|TITTE.*|.*NAZI.*|NEGER.*|NIGGER.*|PENIS.*|PISS.*|PORNO.*|SCHWUCH.*|SEXS?|SEXY.*|SPERMA.*|VAGINA.*|VOTZE.*|WICHS.*|.*FURZ.*|SCHLAMPE.*|BUMS.*|BORDELL.*|VERGEWALT.*|MUSCHIS?|PIMMEL.*|SCHWANZ|HODEN.*|ORGASM.*|KANAKE.*|SAU|SS|SA|HJ|KZ|KZS|ANAL.*|ANUS|DILDO.*|VULVA.*|GEIL.*)$/,
  es: /^(ANOS?|ANAL|CABRON.*|CAC(A|AS)|CAG(A|AR|ADA|ADO|ADAS|ADOS|UE|ON|ONES|O|AN|AS)|CHOCHOS?|COJON.*|CONOS?|CULOS?|FOLLA.*|FOLLE.*|FURCIA.*|GILIPOLL.*|HOSTIAS?|JOD(E|ER|IDO|IDA|A|AN|ES|EN|IENDO|IO)|MARIC.*|MEAR?|MEAD.*|MIERDA.*|NAZIS?|PAJER.*|PEDOS?|PENES?|PICHAS?|POLLAS?|PORNO.*|PUT(A|AS|O|OS|ADA|ADAS|EAR|ERO|ON|ONES)|PRENAR|SEX(O|OS|Y|IS)|TETAS?|TETONA.*|VERGAS?|VIOL(A|AR|O|AN|ADO|ADA|ADOR|E)|VAGINA.*|VULVA.*|ZORRAS?|RAMER.*|FORNIC.*|ORGASM.*|ESPERMA.*|CONDON.*|BOLLERA.*|SUDACA.*|PROSTIT.*|CORRID(A|O)S?)$/,
  it: /^(BAGASC.*|BALDRACC.*|BASTARD.*|BATTON.*|BOCCHIN.*|CACA.*|CAGA.*|CAGH.*|.*CAZZ.*|CHECC.*|CHIAVA(TA|TE|RE|TO)|COGLION.*|CUL(O|I|ATTON.*|ONE|ONA)|FIC(A|ATA|ATE|ONA|HETTA)|FIG(A|HE|ATA|ATE|ONA)|FOTT.*|FREGNA.*|FROCI.*|.*INCUL.*|MERD.*|SMERD.*|MIGNOTT.*|MINCHI.*|NAZI.*|NEGR.*|PATONZ.*|PISCI.*|POMPIN.*|PORNO.*|PUTTAN.*|RICCHION.*|SBORR.*|SBURR.*|SCOPAT(A|E)|STRONZ.*|TETT(A|E|INA|INE|ONA|ONE)|TROI(A|E|AI|AIO|ONE|ONA)|VAFFAN.*|ZINN.*|ZOCCOL.*|PENE|PENI|PENIS|VAGIN.*|VULVA.*|SESS(O|I)|ORGASM.*|SPERMA.*|STUPR.*|ANO|ANALE|ANALI|SEGAIOL.*|FORNIC.*|PROSTIT.*|MERETRIC.*|CESSO|CESSI)$/,
  ru: /^(БЛЯ.*|ГОВН.*|ГЕЙ|ГЕИ|ГЕЕВ|ДЕРЬМ.*|ДРОЧ.*|.*ЕБАТ.*|ЕБА.*|ЕБЛ.*|ЕБУ.*|ЖИД(Ы|А|У|ОМ|ОВ|АМ|ОВСК.*)?|ЖОП.*|ЗАДНИЦ.*|КЛИТОР.*|КОНДОМ.*|ЛЕСБ.*|МАНД(А|Ы|У|Е|ОЙ)|МАСТУРБ.*|МИНЕТ.*|МУДАК.*|МУДИЛ.*|НАЦИСТ.*|НИГГЕР.*|НЕГР.*|ОРГАЗМ.*|ПЕДИК.*|ПЕДЕР.*|ПЕДОФ.*|ПЕНИС.*|.*ПИЗД.*|ПИДОР.*|ПИДАР.*|ПОРНО.*|ПОХОТ.*|ПРОСТИТ.*|СЕКС.*|СИСЬК.*|СИСЕК|СИСЕЧ.*|СОСКИ?|СПЕРМ.*|СРАТЬ|СРАКА|СРАН.*|ССАТЬ|СТРИПТ.*|СУК(А|И|У|ОЙ|АМИ?|АХ)|СУЧК.*|СУЧАР.*|ТИТЬК.*|ТРАХ.*|УБЛЮД.*|ХЕР.*|ХРЕН.*|.*ХУ(Й|Я|Е|Ю|И|ЕМ).*|ШЛЮХ.*|ШАЛАВ.*|ЭРОТИ.*|ЯИЧК.*|БОРДЕЛ.*|БЛУДН.*|ВАГИН.*|ВУЛЬВ.*|ГОНДОН.*|ГОМИК.*|ЗАСРАН.*|ИЗНАСИЛ.*|НАСИЛОВ.*|КОНЧИЛ.*)$/,
  ar: /^(و|ف)?(ال|بال|لل|ب|ل)?(زب|زبي|زبك|زبه|كس|كسك|كسي|كسها|كسم.*|نيك|نيكي|ينيك|انيك|تنيك|منيوك.*|متناك.*|طيز.*|شرموط.*|شراميط.*|قحب.*|قحاب.*|عاهر.*|داعر.*|دعار.*|مومس.*|خرا|خراء|خرائ.*|عرص|معرص.*|لوطي.*|شاذ.*|جنس(ي|يا|يه|ية)|سكس.*|سكسي.*|اباحي.*|قضيب|قضيبي|قضيبك|قضيبه|مهبل.*|فرج(ها|ك|ي)|بظر.*|اغتص.*|يغتصب.*|تغتصب.*|مغتصب.*|نازي.*|زنجي.*|زنوج.*|مؤخرت.*|مؤخرة|ثدي.*|نهود.*|عاهرات|سحاق.*|منوي.*|مني)$/,
  he: /^[והבלמשכ]{0,2}(זונ(ה|ות|תי|תכ)|זיונ.*|זינ|זיינ.*|לזיינ|מזדיינ.*|תזדיינ.*|להזדיינ|הזדיינ.*|זימה|כוס|כוסית.*|כוסיות|קוקסינל.*|חרא|חארה|חרות|שרמוט.*|מניאק.*|סקס.*|סקסי.*|פורנו.*|אונס.*|אנס.*|נאנס.*|פינ|איבר|פות|נרתיק.*|דגדגנ.*|אורגזמ.*|אוננ.*|מאוננ.*|זרע|זונות|יצאנית.*|זנות|הומו|הומוא.*|לסבי.*|נאצי.*|כושי.*|כושונ.*|תחת|ציצי.*|שדיימ|שדיה|שדייכ|שדיכ|דפוק.*|מוצצ.*|מציצ.*|בולבול.*|קונדומ.*|מפגר.*|קקה|פיפי|פלוצ.*|קיבינימ.*)$/,
  zh: /强奸|性交|奸|妓|淫|自杀|屁/u,
};

/** Combien de fois chaque mot paraît, et combien de fois en minuscules. Les mots élidés (« qu' ») sont laissés. */
function compterBible(texte: string) {
  const fois = new Map<string, { toutes: number; minuscules: number }>();
  for (const [brut] of texte.matchAll(/(?<![\p{L}'’])\p{L}+(?!['’]?\p{L})|(?<=['’])\p{L}{2,}/gu)) {
    const mot = enMot(brut);
    const compte = fois.get(mot) ?? { toutes: 0, minuscules: 0 };
    compte.toutes++;
    if (brut === brut.toLowerCase()) compte.minuscules++;
    fois.set(mot, compte);
  }
  return fois;
}

/** Comme `enLettres`, avec les lettres doubles que l'accent ne suffit pas à décrire. */
const enMot = (mot: string) => enLettres(mot.replace(/œ/gi, "oe").replace(/æ/gi, "ae").replaceAll("ß", "ss"));

const frequence = (fois: number): Frequence => (fois >= 30 ? 3 : fois >= 6 ? 2 : fois >= 1 ? 1 : 0);

/** Une liste de fréquences, une ligne par mot : « mot nombre ». Garde les mots vus au moins `minimum` fois. */
function lireFrequences(nom: string, minimum: number) {
  const fois = new Map<string, number>();
  for (const ligne of lire(nom).split("\n")) {
    const [mot, nombre] = ligne.split(" ");
    if (mot) fois.set(enMot(mot), (fois.get(enMot(mot)) ?? 0) + Number(nombre));
  }
  return new Set([...fois].filter(([, n]) => n >= minimum).map(([mot]) => mot));
}

/** Les mots d'une langue. La liste russe a 1,5 million de formes : seules celles qui servent sont gardées. */
function lireListe(langue: Alphabetique) {
  if (langue === "ar" || langue === "he") return [...lireFrequences(`${langue}.txt`, 50)];
  const mots = lire(`${langue}.txt`).split("\n").map((l) => enMot(l.trim()));
  if (langue !== "ru") return mots;
  const utiles = lireFrequences("frequences-ru.txt", 5);
  return mots.filter((mot) => utiles.has(mot));
}

/** Sans voyelle, c'est un sigle. L'arabe et l'hébreu ne les écrivent pas. */
const VOYELLES: Partial<Record<Alphabetique, RegExp>> = {
  fr: /[AEIOUY]/, de: /[AEIOUY]/, es: /[AEIOUY]/, it: /[AEIOUY]/, ru: /[АЕИОУЫЭЮЯ]/,
};

function alphabetique(langue: Alphabetique) {
  const deux = DEUX_LETTRES[langue]?.split(" ").map(enMot);
  const alphabet = new Set(ALPHABETS[langue]);
  const valable = (mot: string) =>
    [...mot].every((l) => alphabet.has(l)) && mot.length >= 2 && mot.length <= LONGUEUR_MAXIMUM && !REFUSES[langue].test(mot) &&
    (mot.length > 2 || !deux || deux.includes(mot)) && (VOYELLES[langue]?.test(mot) ?? true);
  const mots = new Map<string, Frequence>();
  for (const mot of [...lireListe(langue), ...(deux ?? [])]) if (valable(mot)) mots.set(mot, 0);
  for (const [mot, { toutes, minuscules }] of compterBible(lire(`bible-${langue}.txt`).normalize("NFC").replace(/[\u0591-\u05bd\u0640\u064b-\u0652\u0670]/g, ""))) {
    const nom = minuscules < toutes / 2;
    if (valable(mot) && (mots.has(mot) || (mot.length > 2 && toutes >= (langue === "ar" || langue === "he" ? FOIS_FORME : nom ? FOIS_NOM : FOIS_MOT)))) mots.set(mot, frequence(toutes));
  }
  return mots;
}

/** Le chinois : des mots de deux à quatre caractères, tous écrits avec les pierres du sac. */
function chinois() {
  const sac = new Set(Object.values(SACS.zh).join(""));
  const bible = [...lire("bible-zh.xml").matchAll(/<verse[^>]*>([^]*?)<\/verse>/g)].map((v) => v[1]).join("\n");
  const mots = new Map<string, Frequence>();
  for (const ligne of lire("zh.txt").split("\n")) {
    const [mot, fois, genre] = ligne.trim().split(" ");
    // Sans les nombres, ni les noms propres absents de la Bible : cette liste en a trop.
    if (!mot || mot.length < 2 || mot.length > 4 || [...mot].some((c) => !sac.has(c)) || REFUSES.zh.test(mot)) continue;
    const bibliques = bible.split(mot).length - 1;
    if (/^(m|q)/.test(genre) || (/^n[rstz]/.test(genre) && bibliques < 3) || Number(fois) < (bibliques > 0 ? 3 : 10)) continue;
    mots.set(mot, bibliques >= 10 ? 3 : bibliques >= 3 ? 2 : bibliques >= 1 ? 1 : 0);
  }
  return mots;
}

const choisies = process.argv.slice(3);
for (const langue of CODES.filter((code) => choisies.length === 0 || choisies.includes(code))) {
  const mots = langue === "zh" ? chinois() : alphabetique(langue);
  let avant = "";
  let texte = "";
  for (const mot of [...mots.keys()].sort()) {
    let commun = 0;
    while (commun < 7 && commun < mot.length - 1 && avant[commun] === mot[commun]) commun++;
    texte += (mots.get(mot)! * 8 + commun).toString(32) + mot.slice(commun);
    avant = mot;
  }
  writeFileSync(new URL(`../public/mots/${langue}.txt`, import.meta.url), texte);
  const parFrequence = [0, 1, 2, 3].map((f) => [...mots.values()].filter((v) => v === f).length);
  console.log(langue, mots.size, "mots, par fréquence dans la Bible :", parFrequence.join(", "));
}
