import type { Langue } from "./langues.ts";

export interface Traits {
  peau: string;
  cheveux: string;
  robe: string;
  /** Hauteur du bas de la barbe : 205 pour une barbe courte, 270 pour une très longue. */
  barbe?: number;
  /** Cheveux longs. */
  longs?: boolean;
  voile?: string;
  bandeau?: string;
  turban?: string;
  coiffe?: "couronne" | "casque" | "nemes" | "laurier";
}

const CLAIR = "#9a623f";
const MOYEN = "#8d5636";
const BRUN = "#7b472b";
const FONCE = "#6d3e26";
const NOIR = "#2a1710";
const CHATAIN = "#4a2a18";
const ROUX = "#8a3f1c";
const GRIS = "#8b8f99";
const BLANC = "#f1f3f7";

/** Un portrait par personnage cité dans `content/fr/paroles.json`, sous son nom français. */
export const PORTRAITS: Record<string, Traits> = {
  Abraham: { peau: MOYEN, cheveux: BLANC, robe: "#8a4fb8", barbe: 262, voile: "#f2dfb4" },
  Adam: { peau: BRUN, cheveux: NOIR, robe: "#4f8a3a", longs: true, barbe: 208 },
  Agar: { peau: FONCE, cheveux: NOIR, robe: "#d98a3a", longs: true, voile: "#c98a1e" },
  Agrippa: { peau: CLAIR, cheveux: CHATAIN, robe: "#7a2f6e", barbe: 210, coiffe: "couronne" },
  Anne: { peau: MOYEN, cheveux: CHATAIN, robe: "#2f8f9d", longs: true, voile: "#5fa9b8" },
  Caleb: { peau: BRUN, cheveux: NOIR, robe: "#b86d24", barbe: 222, bandeau: "#2f8f9d" },
  "Caïn": { peau: BRUN, cheveux: NOIR, robe: "#6f7f3a", barbe: 205 },
  Dalila: { peau: CLAIR, cheveux: NOIR, robe: "#b3264a", longs: true, bandeau: "#ffc629" },
  Daniel: { peau: BRUN, cheveux: CHATAIN, robe: "#35659b", barbe: 214, turban: "#8a5fb8" },
  David: { peau: MOYEN, cheveux: ROUX, robe: "#d98a3a", bandeau: "#d23a22" },
  "Débora": { peau: FONCE, cheveux: GRIS, robe: "#2f6b52", longs: true, bandeau: "#e8c465" },
  "Élie": { peau: BRUN, cheveux: GRIS, robe: "#7a5230", longs: true, barbe: 266 },
  "Élisabeth": { peau: CLAIR, cheveux: BLANC, robe: "#5d8f6a", longs: true, voile: "#f7c3b2" },
  "Élisée": { peau: CLAIR, cheveux: CHATAIN, robe: "#7a5230", barbe: 240, voile: "#c9b08a" },
  "Ésaïe": { peau: MOYEN, cheveux: BLANC, robe: "#35659b", barbe: 262, turban: "#c98a1e" },
  "Ésaü": { peau: CLAIR, cheveux: ROUX, robe: "#5f7a3a", longs: true, barbe: 246 },
  Esther: { peau: BRUN, cheveux: NOIR, robe: "#8a4fb8", longs: true, coiffe: "couronne" },
  "Étienne": { peau: CLAIR, cheveux: CHATAIN, robe: "#f2efe6" },
  "Ève": { peau: BRUN, cheveux: ROUX, robe: "#4f8a3a", longs: true },
  Gamaliel: { peau: CLAIR, cheveux: BLANC, robe: "#14305f", barbe: 268, voile: "#ffffff" },
  "Gédéon": { peau: MOYEN, cheveux: NOIR, robe: "#a4552d", barbe: 212, bandeau: "#f2efe6" },
  Goliath: { peau: CLAIR, cheveux: NOIR, robe: "#6f7787", barbe: 236, coiffe: "casque" },
  Isaac: { peau: MOYEN, cheveux: CHATAIN, robe: "#e8c465" },
  Jacob: { peau: MOYEN, cheveux: CHATAIN, robe: "#3f86d4", barbe: 216, voile: "#e2f1f6" },
  "Jean-Baptiste": { peau: BRUN, cheveux: CHATAIN, robe: "#9b6a3a", longs: true, barbe: 232 },
  "Jérémie": { peau: CLAIR, cheveux: NOIR, robe: "#5d6b86", voile: "#a9b4c8" },
  Job: { peau: MOYEN, cheveux: GRIS, robe: "#8f8577", barbe: 252 },
  Jonas: { peau: BRUN, cheveux: CHATAIN, robe: "#2f8f9d", barbe: 230, bandeau: "#f2efe6" },
  Jonathan: { peau: CLAIR, cheveux: CHATAIN, robe: "#1f7a4d", bandeau: "#ffc629" },
  Joseph: { peau: BRUN, cheveux: NOIR, robe: "#c9476b", bandeau: "#3f86d4" },
  "Josué": { peau: MOYEN, cheveux: NOIR, robe: "#b3301c", barbe: 226, coiffe: "casque" },
  "Mardochée": { peau: MOYEN, cheveux: GRIS, robe: "#4a4a78", barbe: 246, turban: "#c9476b" },
  Marie: { peau: MOYEN, cheveux: CHATAIN, robe: "#3f86d4", longs: true, voile: "#2f6fb8" },
  Marthe: { peau: CLAIR, cheveux: ROUX, robe: "#d98a3a", longs: true, voile: "#f2efe6" },
  "Moïse": { peau: FONCE, cheveux: BLANC, robe: "#a4552d", barbe: 270 },
  Naaman: { peau: BRUN, cheveux: NOIR, robe: "#2f4f8f", barbe: 208, coiffe: "casque" },
  Naomi: { peau: BRUN, cheveux: GRIS, robe: "#5d6b86", longs: true, voile: "#8a4fb8" },
  Nathan: { peau: FONCE, cheveux: GRIS, robe: "#1f7a4d", barbe: 256, turban: "#f2efe6" },
  "Nathanaël": { peau: MOYEN, cheveux: NOIR, robe: "#7fae4a", barbe: 214 },
  Nebucadnetsar: { peau: BRUN, cheveux: NOIR, robe: "#14305f", longs: true, barbe: 268, coiffe: "couronne" },
  "Néhémie": { peau: CLAIR, cheveux: CHATAIN, robe: "#c08a12", barbe: 228, turban: "#7fd0dc" },
  "Nicodème": { peau: MOYEN, cheveux: GRIS, robe: "#5a3a78", barbe: 250, voile: "#8f6fc0" },
  Paul: { peau: CLAIR, cheveux: CHATAIN, robe: "#c23b5e", barbe: 240, turban: "#ffffff" },
  Pharaon: { peau: BRUN, cheveux: NOIR, robe: "#f2efe6", coiffe: "nemes" },
  Pierre: { peau: MOYEN, cheveux: GRIS, robe: "#b86d24", barbe: 228 },
  Pilate: { peau: CLAIR, cheveux: GRIS, robe: "#ffffff", coiffe: "laurier" },
  Rahab: { peau: BRUN, cheveux: NOIR, robe: "#1f7a4d", longs: true, voile: "#d23a22" },
  Ruth: { peau: CLAIR, cheveux: CHATAIN, robe: "#c9476b", longs: true, voile: "#fff1dc" },
  Salomon: { peau: MOYEN, cheveux: NOIR, robe: "#8a4fb8", barbe: 224, coiffe: "couronne" },
  Samson: { peau: MOYEN, cheveux: NOIR, robe: "#d23a22", longs: true, barbe: 236 },
  Samuel: { peau: BRUN, cheveux: NOIR, robe: "#f2efe6" },
  Sara: { peau: MOYEN, cheveux: BLANC, robe: "#c23b5e", longs: true, voile: "#e08a5a" },
  "Saül": { peau: CLAIR, cheveux: ROUX, robe: "#4a5a2a", barbe: 244, coiffe: "couronne" },
  "Siméon": { peau: FONCE, cheveux: BLANC, robe: "#3f86d4", barbe: 270, voile: "#ffffff" },
  Thomas: { peau: CLAIR, cheveux: CHATAIN, robe: "#2f8f9d", barbe: 225 },
  "Zachée": { peau: MOYEN, cheveux: CHATAIN, robe: "#d9961a", barbe: 208, turban: "#1f7a4d" },
};

/** Noms des personnages dans les autres langues, quand ils diffèrent du français. */
export const NOMS_TRADUITS: Record<Exclude<Langue, "fr">, Record<string, string>> = {
  en: {
    Cain: "Caïn", Delilah: "Dalila", Deborah: "Débora", Elijah: "Élie", Elisabeth: "Élisabeth", Elisha: "Élisée",
    Esau: "Ésaü", Eve: "Ève", Gideon: "Gédéon", Hagar: "Agar", Hannah: "Anne", Isaiah: "Ésaïe", Jeremiah: "Jérémie",
    "John the Baptist": "Jean-Baptiste", Jonah: "Jonas", Joshua: "Josué", Martha: "Marthe", Mary: "Marie",
    Mordecai: "Mardochée", Moses: "Moïse", Nathanael: "Nathanaël", Nebuchadnezzar: "Nebucadnetsar",
    Nehemiah: "Néhémie", Nicodemus: "Nicodème", Peter: "Pierre", Pharaoh: "Pharaon", Sarah: "Sara", Saul: "Saül",
    Simeon: "Siméon", Solomon: "Salomon", Stephen: "Étienne", Zacchaeus: "Zachée",
  },
  de: {
    Debora: "Débora", Delila: "Dalila", Elia: "Élie", Elisa: "Élisée", Elisabeth: "Élisabeth", Esau: "Ésaü", Eva: "Ève",
    Gideon: "Gédéon", Hagar: "Agar", Hanna: "Anne", Hiob: "Job", Isaak: "Isaac", Jakob: "Jacob", Jeremia: "Jérémie",
    Jesaja: "Ésaïe", "Johannes der Täufer": "Jean-Baptiste", Jona: "Jonas", Josua: "Josué", Kain: "Caïn",
    Kaleb: "Caleb", Mardochai: "Mardochée", Maria: "Marie", Martha: "Marthe", Mose: "Moïse", Naeman: "Naaman",
    Naemi: "Naomi", Nathanael: "Nathanaël", Nebukadnezar: "Nebucadnetsar", Nehemia: "Néhémie", Nikodemus: "Nicodème",
    Paulus: "Paul", Petrus: "Pierre", Pharao: "Pharaon", Pilatus: "Pilate", Salomo: "Salomon", Saul: "Saül",
    Simeon: "Siméon", Simson: "Samson", Stephanus: "Étienne", Zachäus: "Zachée",
  },
  es: {
    Adán: "Adam", Agripa: "Agrippa", Ana: "Anne", Caín: "Caïn", Elisabet: "Élisabeth", Eliseo: "Élisée", Elías: "Élie",
    Esaú: "Ésaü", Esteban: "Étienne", Ester: "Esther", Eva: "Ève", Faraón: "Pharaon", Gedeón: "Gédéon",
    Goliat: "Goliath", Isaías: "Ésaïe", Jeremías: "Jérémie", Jonatán: "Jonathan", Jonás: "Jonas", José: "Joseph",
    "Juan el Bautista": "Jean-Baptiste", Mardoqueo: "Mardochée", Marta: "Marthe", María: "Marie", Moisés: "Moïse",
    Naamán: "Naaman", Nabucodonosor: "Nebucadnetsar", Natanael: "Nathanaël", Natán: "Nathan", Nehemías: "Néhémie",
    Nicodemo: "Nicodème", Noemí: "Naomi", Pablo: "Paul", Pedro: "Pierre", Pilato: "Pilate", Rut: "Ruth",
    Salomón: "Salomon", Sansón: "Samson", Saúl: "Saül", Simeón: "Siméon", Tomás: "Thomas", Zaqueo: "Zachée",
  },
  it: {
    Abramo: "Abraham", Adamo: "Adam", Anna: "Anne", Caino: "Caïn", Daniele: "Daniel", Davide: "David", Debora: "Débora",
    Elia: "Élie", Elisabetta: "Élisabeth", Eliseo: "Élisée", Esaù: "Ésaü", Ester: "Esther", Eva: "Ève",
    Faraone: "Pharaon", Gamaliele: "Gamaliel", Gedeone: "Gédéon", Geremia: "Jérémie", Giacobbe: "Jacob", Giobbe: "Job",
    Giona: "Jonas", Gionatan: "Jonathan", Giosuè: "Josué", "Giovanni Battista": "Jean-Baptiste", Giuseppe: "Joseph",
    Golia: "Goliath", Isacco: "Isaac", Isaia: "Ésaïe", Mardocheo: "Mardochée", Maria: "Marie", Marta: "Marthe",
    Mosè: "Moïse", Nabucodonosor: "Nebucadnetsar", Natan: "Nathan", Natanaele: "Nathanaël", Neemia: "Néhémie",
    Nicodemo: "Nicodème", Paolo: "Paul", Pietro: "Pierre", Pilato: "Pilate", Raab: "Rahab", Rut: "Ruth",
    Salomone: "Salomon", Samuele: "Samuel", Sansone: "Samson", Saul: "Saül", Simeone: "Siméon", Stefano: "Étienne",
    Tommaso: "Thomas", Zaccheo: "Zachée",
  },
  zh: {
    乃缦: "Naaman", 亚伯拉罕: "Abraham", 亚基帕: "Agrippa", 亚当: "Adam", 以利亚: "Élie", 以利沙: "Élisée", 以扫: "Ésaü", 以撒: "Isaac",
    以斯帖: "Esther", 以赛亚: "Ésaïe", 伊利莎白: "Élisabeth", 但以理: "Daniel", 保罗: "Paul", 参孙: "Samson", 司提反: "Étienne", 哈拿: "Anne",
    喇合: "Rahab", 基甸: "Gédéon", 夏娃: "Ève", 夏甲: "Agar", 多马: "Thomas", 大利拉: "Dalila", 大卫: "David", 尼哥德慕: "Nicodème",
    尼布甲尼撒: "Nebucadnetsar", 尼希米: "Néhémie", 底波拉: "Débora", 彼得: "Pierre", 彼拉多: "Pilate", 所罗门: "Salomon", 扫罗: "Saül",
    拿但业: "Nathanaël", 拿俄米: "Naomi", 拿单: "Nathan", 摩西: "Moïse", 撒拉: "Sara", 撒母耳: "Samuel", 撒该: "Zachée",
    施洗约翰: "Jean-Baptiste", 末底改: "Mardochée", 歌利亚: "Goliath", 法老: "Pharaon", 约书亚: "Josué", 约伯: "Job", 约拿: "Jonas",
    约拿单: "Jonathan", 约瑟: "Joseph", 耶利米: "Jérémie", 西面: "Siméon", 该隐: "Caïn", 路得: "Ruth", 迦勒: "Caleb", 迦玛列: "Gamaliel",
    雅各: "Jacob", 马利亚: "Marie", 马大: "Marthe",
  },
  ru: {
    Авраам: "Abraham", Агарь: "Agar", Агриппа: "Agrippa", Адам: "Adam", Анна: "Anne", Гамалиил: "Gamaliel", Гедеон: "Gédéon",
    Голиаф: "Goliath", Давид: "David", Далида: "Dalila", Даниил: "Daniel", Девора: "Débora", Ева: "Ève", Елисавета: "Élisabeth",
    Елисей: "Élisée", Есфирь: "Esther", Закхей: "Zachée", Иаков: "Jacob", Иеремия: "Jérémie", "Иисус Навин": "Josué",
    Илия: "Élie", "Иоанн Креститель": "Jean-Baptiste", Иов: "Job", Иона: "Jonas", Ионафан: "Jonathan", Иосиф: "Joseph",
    Исаак: "Isaac", Исав: "Ésaü", Исаия: "Ésaïe", Каин: "Caïn", Мардохей: "Mardochée", Мария: "Marie", Марфа: "Marthe",
    Моисей: "Moïse", Навуходоносор: "Nebucadnetsar", Нафан: "Nathan", Нафанаил: "Nathanaël", Нееман: "Naaman", Неемия: "Néhémie",
    Никодим: "Nicodème", Ноеминь: "Naomi", Павел: "Paul", Пилат: "Pilate", Пётр: "Pierre", Раав: "Rahab", Руфь: "Ruth",
    Самсон: "Samson", Самуил: "Samuel", Сарра: "Sara", Саул: "Saül", Симеон: "Siméon", Соломон: "Salomon", Стефан: "Étienne",
    Фараон: "Pharaon", Фома: "Thomas", Халев: "Caleb",
  },
  ar: {
    آدم: "Adam", أستير: "Esther", أغريباس: "Agrippa", أليشع: "Élisée", أليصابات: "Élisabeth", أيوب: "Job", إبراهيم: "Abraham",
    إرميا: "Jérémie", إسحاق: "Isaac", إشعياء: "Ésaïe", إيليا: "Élie", استفانوس: "Étienne", بطرس: "Pierre", بولس: "Paul",
    بيلاطس: "Pilate", توما: "Thomas", جدعون: "Gédéon", جليات: "Goliath", حنة: "Anne", حواء: "Ève", دانيال: "Daniel",
    داود: "David", دبورة: "Débora", دليلة: "Dalila", راحاب: "Rahab", راعوث: "Ruth", زكا: "Zachée", سارة: "Sara",
    سليمان: "Salomon", سمعان: "Siméon", شاول: "Saül", شمشون: "Samson", صموئيل: "Samuel", عيسو: "Ésaü", غمالائيل: "Gamaliel",
    فرعون: "Pharaon", قايين: "Caïn", كالب: "Caleb", مرثا: "Marthe", مردخاي: "Mardochée", مريم: "Marie", موسى: "Moïse",
    ناثان: "Nathan", نبوخذناصر: "Nebucadnetsar", نثنائيل: "Nathanaël", نحميا: "Néhémie", نعمان: "Naaman", نعمي: "Naomi",
    نيقوديموس: "Nicodème", هاجر: "Agar", يشوع: "Josué", يعقوب: "Jacob", "يوحنا المعمدان": "Jean-Baptiste", يوسف: "Joseph",
    يوناثان: "Jonathan", يونان: "Jonas",
  },
  he: {
    אברהם: "Abraham", אגריפס: "Agrippa", אדם: "Adam", איוב: "Job", אליהו: "Élie", אלישבע: "Élisabeth", אלישע: "Élisée",
    אסתר: "Esther", גדעון: "Gédéon", גלית: "Goliath", גמליאל: "Gamaliel", דבורה: "Débora", דוד: "David", דלילה: "Dalila",
    דניאל: "Daniel", הגר: "Agar", זכי: "Zachée", חוה: "Ève", חנה: "Anne", יהונתן: "Jonathan", יהושע: "Josué",
    "יוחנן המטביל": "Jean-Baptiste", יונה: "Jonas", יוסף: "Joseph", יעקב: "Jacob", יצחק: "Isaac", ירמיהו: "Jérémie",
    ישעיהו: "Ésaïe", כלב: "Caleb", מרדכי: "Mardochée", מרים: "Marie", מרתא: "Marthe", משה: "Moïse", נבוכדנאצר: "Nebucadnetsar",
    נחמיה: "Néhémie", נעמי: "Naomi", נעמן: "Naaman", נקדימון: "Nicodème", נתן: "Nathan", נתנאל: "Nathanaël", סטפנוס: "Étienne",
    עשו: "Ésaü", פולוס: "Paul", פטרוס: "Pierre", פילטוס: "Pilate", פרעה: "Pharaon", קין: "Caïn", רות: "Ruth", רחב: "Rahab",
    שאול: "Saül", שלמה: "Salomon", שמואל: "Samuel", שמעון: "Siméon", שמשון: "Samson", שרה: "Sara", תומא: "Thomas",
  },
};

/** Nom sous lequel trouver le portrait d'un personnage, écrit dans la langue donnée. */
export const clePortrait = (nom: string, langue: Langue) => (langue === "fr" ? nom : NOMS_TRADUITS[langue][nom] ?? nom);
