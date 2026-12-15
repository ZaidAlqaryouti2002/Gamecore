const types = [
    ['Headset', /\b(?:headsets?|headphones?|earphones?)\b|سماع(?:ة|ه|ات)|هيد\s?(?:سيت|ست|فون)/i],
    ['Controller', /\b(?:controllers?|gamepads?|joy[- ]?cons?)\b|كنترولر|يدات|(?:^|\s)(?:ال)?يد(?=\s|$)/i],
    ['Dock', /\b(?:docks?|docking stations?)\b|قاعدة شحن/i],
    ['Case', /\bcases?\b|حقيبة|شنطة|جراب/i],
    ['Keyboard', /\bkeyboards?\b|كيبورد|لوحة مفاتيح/i],
    ['Mouse', /\b(?:mouse|mice)\b|ماوس/i],
    ['Microphone', /\b(?:microphones?|mics?)\b|ميكروفون|مايك/i],
];

export function requestedTypes(question) {
    const query = question.normalize('NFKD').replace(/[\p{M}ـ]/gu, '');
    return types.filter(([, pattern]) => pattern.test(query)).map(([type]) => type);
}
