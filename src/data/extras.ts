// Nomes curtos traduzidos que não ficam nos arquivos de textos: signos (nome e mecânica), elementos, raridades e tabuleiros.
// O português é o original (signos.ts, raridades.ts, cosmeticos.ts); aqui ficam os outros idiomas.
import type { Idioma } from './idioma';
import type { Raridade, Signo } from './schema';

type Lingua = Exclude<Idioma, 'pt'>;

/** Signo: [nome, mecânica principal]. */
export const SIGNOS_I18N: Record<Lingua, Record<Signo, [string, string]>> = {
  en: {
    aries: ['Aries', 'Ram'], touro: ['Taurus', 'Steadfast'], gemeos: ['Gemini', 'Duplicate'], cancer: ['Cancer', 'Armor'],
    leao: ['Leo', 'Leadership'], virgem: ['Virgo', 'Heal'], libra: ['Libra', 'Judgment'], escorpiao: ['Scorpio', 'Final Sting'],
    sagitario: ['Sagittarius', 'True Aim'], capricornio: ['Capricorn', 'Ascend'], aquario: ['Aquarius', 'Spells'], peixes: ['Pisces', 'Illusion'],
  },
  es: {
    aries: ['Aries', 'Embestida'], touro: ['Tauro', 'Inquebrantable'], gemeos: ['Géminis', 'Duplicar'], cancer: ['Cáncer', 'Caparazón'],
    leao: ['Leo', 'Liderazgo'], virgem: ['Virgo', 'Curación'], libra: ['Libra', 'Juicio'], escorpiao: ['Escorpio', 'Aguijón Final'],
    sagitario: ['Sagitario', 'Puntería'], capricornio: ['Capricornio', 'Ascensión'], aquario: ['Acuario', 'Hechizos'], peixes: ['Piscis', 'Ilusión'],
  },
  fr: {
    aries: ['Bélier', 'Charge du Bélier'], touro: ['Taureau', 'Inébranlable'], gemeos: ['Gémeaux', 'Dupliquer'], cancer: ['Cancer', 'Carapace'],
    leao: ['Lion', 'Commandement'], virgem: ['Vierge', 'Soin'], libra: ['Balance', 'Jugement'], escorpiao: ['Scorpion', 'Dard Final'],
    sagitario: ['Sagittaire', 'Visée Parfaite'], capricornio: ['Capricorne', 'Ascension'], aquario: ['Verseau', 'Sorts'], peixes: ['Poissons', 'Illusion'],
  },
  de: {
    aries: ['Widder', 'Rammstoß'], touro: ['Stier', 'Unerschütterlich'], gemeos: ['Zwillinge', 'Verdoppeln'], cancer: ['Krebs', 'Panzer'],
    leao: ['Löwe', 'Anführer'], virgem: ['Jungfrau', 'Heilung'], libra: ['Waage', 'Urteil'], escorpiao: ['Skorpion', 'Letzter Stich'],
    sagitario: ['Schütze', 'Volltreffer'], capricornio: ['Steinbock', 'Aufstieg'], aquario: ['Wassermann', 'Zauber'], peixes: ['Fische', 'Illusion'],
  },
  it: {
    aries: ['Ariete', 'Carica'], touro: ['Toro', 'Incrollabile'], gemeos: ['Gemelli', 'Duplicare'], cancer: ['Cancro', 'Corazza'],
    leao: ['Leone', 'Comando'], virgem: ['Vergine', 'Cura'], libra: ['Bilancia', 'Giudizio'], escorpiao: ['Scorpione', 'Pungiglione Finale'],
    sagitario: ['Sagittario', 'Mira Perfetta'], capricornio: ['Capricorno', 'Ascesa'], aquario: ['Acquario', 'Incantesimi'], peixes: ['Pesci', 'Illusione'],
  },
  ru: {
    aries: ['Овен', 'Таран'], touro: ['Телец', 'Непоколебимость'], gemeos: ['Близнецы', 'Удвоение'], cancer: ['Рак', 'Панцирь'],
    leao: ['Лев', 'Лидерство'], virgem: ['Дева', 'Исцеление'], libra: ['Весы', 'Правосудие'], escorpiao: ['Скорпион', 'Последнее жало'],
    sagitario: ['Стрелец', 'Меткость'], capricornio: ['Козерог', 'Восхождение'], aquario: ['Водолей', 'Заклинания'], peixes: ['Рыбы', 'Иллюзия'],
  },
  tr: {
    aries: ['Koç', 'Toslama'], touro: ['Boğa', 'Sarsılmaz'], gemeos: ['İkizler', 'Çoğalt'], cancer: ['Yengeç', 'Kabuk'],
    leao: ['Aslan', 'Liderlik'], virgem: ['Başak', 'Şifa'], libra: ['Terazi', 'Yargı'], escorpiao: ['Akrep', 'Son İğne'],
    sagitario: ['Yay', 'Keskin Nişan'], capricornio: ['Oğlak', 'Yükseliş'], aquario: ['Kova', 'Büyüler'], peixes: ['Balık', 'İllüzyon'],
  },
};

/** Elementos (a chave continua em português: é usada no código). */
export const ELEMENTOS_I18N: Record<Lingua, Record<'Fogo' | 'Terra' | 'Ar' | 'Água', string>> = {
  en: { Fogo: 'Fire', Terra: 'Earth', Ar: 'Air', 'Água': 'Water' },
  es: { Fogo: 'Fuego', Terra: 'Tierra', Ar: 'Aire', 'Água': 'Agua' },
  fr: { Fogo: 'Feu', Terra: 'Terre', Ar: 'Air', 'Água': 'Eau' },
  de: { Fogo: 'Feuer', Terra: 'Erde', Ar: 'Luft', 'Água': 'Wasser' },
  it: { Fogo: 'Fuoco', Terra: 'Terra', Ar: 'Aria', 'Água': 'Acqua' },
  ru: { Fogo: 'Огонь', Terra: 'Земля', Ar: 'Воздух', 'Água': 'Вода' },
  tr: { Fogo: 'Ateş', Terra: 'Toprak', Ar: 'Hava', 'Água': 'Su' },
};

export const RARIDADES_I18N: Record<Lingua, Record<Raridade, string>> = {
  en: { c: 'Common', r: 'Rare', e: 'Epic', l: 'Legendary' },
  es: { c: 'Común', r: 'Rara', e: 'Épica', l: 'Legendaria' },
  fr: { c: 'Commune', r: 'Rare', e: 'Épique', l: 'Légendaire' },
  de: { c: 'Gewöhnlich', r: 'Selten', e: 'Episch', l: 'Legendär' },
  it: { c: 'Comune', r: 'Rara', e: 'Epica', l: 'Leggendaria' },
  ru: { c: 'Обычная', r: 'Редкая', e: 'Эпическая', l: 'Легендарная' },
  tr: { c: 'Sıradan', r: 'Nadir', e: 'Epik', l: 'Efsanevi' },
};

/** Nomes dos tabuleiros (o inglês fica em cosmeticos.ts, junto com o português). */
export const TABULEIROS_I18N: Record<Exclude<Lingua, 'en'>, Record<string, string>> = {
  es: { 'tab-aurora': 'Aurora Eterna', 'av-embaixador': 'Embajador Cósmico', 'tab-classico': 'Mármol Celestial', 'tab-ouro': 'Trono Solar', 'tab-jardim': 'Jardín de Virgo', 'tab-gelo': 'Glaciar Eterno', 'tab-fogo': 'Forja de Aries', 'tab-rosa': 'Cuarzo de Libra', 'tab-abismo': 'Abismo de Piscis', 'tab-obsidiana': 'Obsidiana Abisal', 'fx-racha': 'Grieta Clásica', 'fx-meteoro': 'Meteoro Estelar', 'fx-gelo': 'Prisión de Hielo', 'fx-julgamento': 'Juicio Celestial', 'fx-buraco': 'Agujero Negro', 'em-ola': '¡Hola!', 'em-boa': '¡Buena jugada!', 'em-haha': '¡Jaja!', 'em-uau': '¡Guau!', 'em-grr': '¡Grrr!', 'em-gg': '¡Buen juego!', 'em-carneiro': '¡Victoria!', 'em-caranguejo': '¡Buaaa!', 'em-leao': 'Tranqui', 'em-tempestade': '¡Qué rabia!', 'em-peixes': '¡Me encanta!', 'em-escorpiao': '¡Muajaja!' },
  fr: { 'tab-aurora': 'Aurore Éternelle', 'av-embaixador': 'Ambassadeur Cosmique', 'tab-classico': 'Marbre Céleste', 'tab-ouro': 'Trône Solaire', 'tab-jardim': 'Jardin de la Vierge', 'tab-gelo': 'Glacier Éternel', 'tab-fogo': 'Forge du Bélier', 'tab-rosa': 'Quartz de la Balance', 'tab-abismo': 'Abysse des Poissons', 'tab-obsidiana': 'Obsidienne Abyssale', 'fx-racha': 'Fissure Classique', 'fx-meteoro': 'Météore Stellaire', 'fx-gelo': 'Prison de Glace', 'fx-julgamento': 'Jugement Céleste', 'fx-buraco': 'Trou Noir', 'em-ola': 'Salut !', 'em-boa': 'Bien joué !', 'em-haha': 'Haha !', 'em-uau': 'Waouh !', 'em-grr': 'Grrr !', 'em-gg': 'Bonne partie !', 'em-carneiro': 'Victoire !', 'em-caranguejo': 'Ouiiin !', 'em-leao': 'Trop cool', 'em-tempestade': 'Quelle rage !', 'em-peixes': 'Coup de cœur !', 'em-escorpiao': 'Mouahaha !' },
  de: { 'tab-aurora': 'Ewige Aurora', 'av-embaixador': 'Kosmischer Botschafter', 'tab-classico': 'Himmelsmarmor', 'tab-ouro': 'Sonnenthron', 'tab-jardim': 'Garten der Jungfrau', 'tab-gelo': 'Ewiger Gletscher', 'tab-fogo': 'Schmiede des Widders', 'tab-rosa': 'Quarz der Waage', 'tab-abismo': 'Abgrund der Fische', 'tab-obsidiana': 'Abgrund-Obsidian', 'fx-racha': 'Klassischer Riss', 'fx-meteoro': 'Sternenmeteor', 'fx-gelo': 'Eisgefängnis', 'fx-julgamento': 'Himmlisches Urteil', 'fx-buraco': 'Schwarzes Loch', 'em-ola': 'Hallo!', 'em-boa': 'Guter Zug!', 'em-haha': 'Haha!', 'em-uau': 'Wow!', 'em-grr': 'Grrr!', 'em-gg': 'Gutes Spiel!', 'em-carneiro': 'Sieg!', 'em-caranguejo': 'Buhuu!', 'em-leao': 'Ganz cool', 'em-tempestade': 'So sauer!', 'em-peixes': 'Liebe es!', 'em-escorpiao': 'Muahaha!' },
  it: { 'tab-aurora': 'Aurora Eterna', 'av-embaixador': 'Ambasciatore Cosmico', 'tab-classico': 'Marmo Celeste', 'tab-ouro': 'Trono Solare', 'tab-jardim': 'Giardino della Vergine', 'tab-gelo': 'Ghiacciaio Eterno', 'tab-fogo': "Forgia dell'Ariete", 'tab-rosa': 'Quarzo della Bilancia', 'tab-abismo': 'Abisso dei Pesci', 'tab-obsidiana': 'Ossidiana Abissale', 'fx-racha': 'Crepa Classica', 'fx-meteoro': 'Meteora Stellare', 'fx-gelo': 'Prigione di Ghiaccio', 'fx-julgamento': 'Giudizio Celeste', 'fx-buraco': 'Buco Nero', 'em-ola': 'Ciao!', 'em-boa': 'Bella mossa!', 'em-haha': 'Ahah!', 'em-uau': 'Wow!', 'em-grr': 'Grrr!', 'em-gg': 'Bella partita!', 'em-carneiro': 'Vittoria!', 'em-caranguejo': 'Buaaa!', 'em-leao': 'Tranquillo', 'em-tempestade': 'Che rabbia!', 'em-peixes': 'Adoro!', 'em-escorpiao': 'Muahaha!' },
  ru: { 'tab-aurora': 'Вечная Аврора', 'av-embaixador': 'Космический посол', 'tab-classico': 'Небесный мрамор', 'tab-ouro': 'Солнечный трон', 'tab-jardim': 'Сад Девы', 'tab-gelo': 'Вечный ледник', 'tab-fogo': 'Кузница Овна', 'tab-rosa': 'Кварц Весов', 'tab-abismo': 'Бездна Рыб', 'tab-obsidiana': 'Обсидиан бездны', 'fx-racha': 'Классический раскол', 'fx-meteoro': 'Звёздный метеор', 'fx-gelo': 'Ледяная тюрьма', 'fx-julgamento': 'Небесный суд', 'fx-buraco': 'Чёрная дыра', 'em-ola': 'Привет!', 'em-boa': 'Отличный ход!', 'em-haha': 'Ха-ха!', 'em-uau': 'Ух ты!', 'em-grr': 'Ррр!', 'em-gg': 'Хорошая игра!', 'em-carneiro': 'Победа!', 'em-caranguejo': 'Ыыы!', 'em-leao': 'Спокойно', 'em-tempestade': 'Бесит!', 'em-peixes': 'Обожаю!', 'em-escorpiao': 'Муахаха!' },
  tr: { 'tab-aurora': 'Sonsuz Aurora', 'av-embaixador': 'Kozmik Elçi', 'tab-classico': 'Göksel Mermer', 'tab-ouro': 'Güneş Tahtı', 'tab-jardim': 'Başak Bahçesi', 'tab-gelo': 'Sonsuz Buzul', 'tab-fogo': 'Koç Ocağı', 'tab-rosa': 'Terazi Kuvarsı', 'tab-abismo': 'Balık Uçurumu', 'tab-obsidiana': 'Uçurum Obsidyeni', 'fx-racha': 'Klasik Çatlak', 'fx-meteoro': 'Yıldız Meteoru', 'fx-gelo': 'Buz Hapishanesi', 'fx-julgamento': 'Göksel Yargı', 'fx-buraco': 'Kara Delik', 'em-ola': 'Selam!', 'em-boa': 'Güzel hamle!', 'em-haha': 'Haha!', 'em-uau': 'Vay!', 'em-grr': 'Grrr!', 'em-gg': 'İyi oyundu!', 'em-carneiro': 'Zafer!', 'em-caranguejo': 'Ühüü!', 'em-leao': 'Rahat', 'em-tempestade': 'Çok kızgınım!', 'em-peixes': 'Bayıldım!', 'em-escorpiao': 'Muahaha!' },
};
