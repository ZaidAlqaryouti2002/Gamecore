import { isHandheld } from './storefrontData.js';

function normalizeSearch(text) {
    return String(text ?? '').toLowerCase().normalize('NFKD')
        .replace(/\p{M}|ـ/gu, '')
        .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
        .replace(/\bg\.?t\.?a\b\.?/g, 'grand theft auto')
        .replace(/\b(?:playstation|ps)[\s-]*([345])\b/g, 'ps$1')
        .replace(/\b(?:x-box|x box)\b/g, 'xbox')
        .replace(/\b(?:game\s+pad|gamepad|joy\s+pad)\b/g, 'controller')
        .replace(/\bhand[ -]?helds?\b|(?:ال)?(?:اجهزة|جهاز)\s+(?:ال)?محمول(?:ة)?|هاند\s*هيلد/g, 'handheld')
        .replace(/\b(?:headphones|headsets)\b/g, 'headset')
        .replace(/\b(?:xii|xi|ix|viii|vii|vi|iv|iii|ii|v)\b/g, numeral =>
            ({ ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, xi: 11, xii: 12 })[numeral])
        .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function nearWord(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    if (a.length > b.length) return nearWord(b, a);
    let index = 0;
    while (index < a.length && a[index] === b[index]) index++;
    if (a.length < b.length) return a.slice(index) === b.slice(index + 1);
    return a.slice(index + 1) === b.slice(index + 1)
        || (a[index] === b[index + 1] && a[index + 1] === b[index] && a.slice(index + 2) === b.slice(index + 2));
}

function nearShoppingWord(term, word) {
    if (nearWord(term, word)) return true;
    if (term.length < 6 || word.length < 6 || term.slice(0, 2) !== word.slice(0, 2)) return false;
    return [...term].some((_, index) => nearWord(term.slice(0, index) + term.slice(index + 1), word))
        || [...word].some((_, index) => nearWord(term, word.slice(0, index) + word.slice(index + 1)));
}

export function catalogSearchScore(product, query) {
    const text = query.toLowerCase().normalize('NFKD').replace(/\p{M}|ـ/gu, '').trim()
        .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15));
    if (!text) return 1;

    const budget = /(?:under|up to|below|تحت|اقل من|بحدود|ميزانيتي|معي)\s*(?:jod\s*)?(\d+(?:\.\d+)?)\s*(?:jod|دينار)?/i;
    const limit = text.match(budget);
    if (limit && !(Number(product.price) <= Number(limit[1]))) return 0;

    const phrase = normalizeSearch(text.replace(budget, '')
        .replace(/\bg\.t\.a\.?/g, 'gta')
        .replace(/\b(?:i want|i need|looking for|for|a|an|with)\b/g, ' ')
        .replace(/(?:^|\s)(?:بدي|اريد|انا|مع|عشان|العبها|اخوي|معي)(?=\s|$)/g, ' ')
        .replace(/ب?نفس الشاشة|(?:ال)?شاشة منقسمة|لعب محلي/g, ' local multiplayer ')
        .replace(/(?:بدون|بلا)\s+(?:اقراص|قارئ اقراص)|نسخة رقمية/g, ' digital ')
        .replace(/(?:لعبة|العاب)/g, ' games ')
        .replace(/(?:اكس\s*بوكس|اكسبوكس)/g, ' xbox ')
        .replace(/(?:بلاي\s*ستيشن|بلايستيشن)\s*([45])/g, 'ps$1')
        .replace(/(?:سماعة|سماعات)/g, 'headset')
        .replace(/لاسلكية|لاسلكي/g, 'wireless')
        .replace(/(?:لل?\s*)?ps\s*([45])\b/g, ' ps$1 ')
        .replace(/\bgta(?=6\b)/g, 'gta '));
    if (!phrase) return limit ? 1 : 0;
    if (/^(?:consoles?|gaming devices?)$/.test(phrase)) return product.category === 'gaming-devices' ? 80 : 0;
    if (/^handheld docks?$/.test(phrase) && product.type !== 'Dock') return 0;
    if (phrase === 'handheld') return isHandheld(product) ? 80 : 0;

    const name = normalizeSearch(product.name);
    if (name === phrase) return 100;
    if (name.startsWith(phrase)) return 80;
    if (name.includes(phrase)) return 65;

    const nameWords = name.split(' ').filter(Boolean);
    const terms = phrase.split(' ');
    if (terms.length === 1 && phrase.length >= 3) {
        const compactName = nameWords.join('');
        if (compactName === phrase) return 90;
        if (compactName.startsWith(phrase)) return 74;
    }

    // Match ordered word prefixes, such as "wire gam head", before broader catalog matches.
    if (terms.length > 1 && terms.every(term => term.length >= 2 || /^\d$/u.test(term))) {
        let nextIndex = 0;
        const orderedMatch = terms.every(term => {
            const index = nameWords.findIndex((word, position) => position >= nextIndex && word.startsWith(term));
            if (index === -1) return false;
            nextIndex = index + 1;
            return true;
        });
        if (orderedMatch) return 55;
    }

    const initials = nameWords.filter(word => /^\p{L}/u.test(word)).map(word => word[0]).join('');
    const compactQuery = terms.join('');
    const alphabeticInitials = terms.length === 1 || terms.every(term => /^\p{L}$/u.test(term));
    if (alphabeticInitials && compactQuery.length >= 2) {
        if (initials === compactQuery) return 52;
        if (initials.startsWith(compactQuery)) return 44;
    }

    const searchFeatures = (product.features ?? []).map(feature => feature === 'digital-only' ? 'digital' : feature);
    const primaryWords = [name, product.brand, product.category, product.genre, product.type, product.platform, product.platforms, searchFeatures]
        .flat().map(normalizeSearch).join(' ').split(' ').filter(Boolean);
    const descriptionWords = normalizeSearch(product.description).split(' ');
    let score = 0;
    for (const term of terms) {
        if (primaryWords.includes(term)) score += 12;
        else if (term.length >= 2 && initials.startsWith(term)) score += 16;
        else if (term.length >= 2 && primaryWords.some(word => word.startsWith(term))) score += 8;
        else if (term.length >= 4 && /^\p{L}+$/u.test(term)
            && nameWords.some(word => /^\p{L}+$/u.test(word) && nearShoppingWord(term, word))) score += 6;
        else if (descriptionWords.includes(term)) score += 4;
        else if (term.length >= 4 && /^\p{L}+$/u.test(term)
            && primaryWords.some(word => /^\p{L}+$/u.test(word) && nearWord(term, word))) score += 2;
        else return 0;
    }
    return Math.min(60, score / terms.length);
}

export function matchesCatalogSearch(product, query) {
    return catalogSearchScore(product, query) > 0;
}
