<?php

namespace App\Services;

use App\Models\Product;

class StoreShoppingIntent
{
    private const PLATFORMS = [
        'PS5' => '/(?<![a-z0-9])(?:ps|playstation)\s*-?\s*5(?![a-z0-9])|بلاي\s*ستيشن\s*5/iu',
        'PS4' => '/(?<![a-z0-9])(?:ps|playstation)\s*-?\s*4(?![a-z0-9])|بلاي\s*ستيشن\s*4/iu',
        'Xbox Series X' => '/\bx[\s-]*box\s+series\s*x\b|(?:اكس|إكس)\s*بوكس\s*سيريس\s*(?:اكس|إكس|x)/iu',
        'Xbox Series S' => '/\bx[\s-]*box\s+series\s*s\b|(?:اكس|إكس)\s*بوكس\s*سيريس\s*(?:اس|إس|s)/iu',
        'Xbox One' => '/\bx[\s-]*box\s+one\b|(?:اكس|إكس)\s*بوكس\s*ون/iu',
        'Nintendo Switch' => '/\b(?:nintendo\s+)?switch\b|سويتش/iu',
        'Xbox' => '/\bx[\s-]*box\b|(?:اكس|إكس)\s*بوكس/iu',
        'PlayStation' => '/\b(?:playstation|ps[345])\b|بلاي\s*ستيشن/iu',
        'PC' => '/\b(?:pc|windows)\b|كمبيوتر/iu',
    ];

    private const FEATURES = [
        'disc' => ['Supports physical discs.', 'يدعم الأقراص.'],
        'digital-only' => ['Digital edition without a disc drive.', 'نسخة رقمية بدون قارئ أقراص.'],
        'local-multiplayer' => ['Supports local multiplayer on the same console.', 'يدعم اللعب المحلي لشخصين أو أكثر على نفس الجهاز.'],
        'split-screen' => ['Supports split-screen multiplayer.', 'يدعم اللعب بشاشة منقسمة.'],
        'wireless' => ['Listed as wireless.', 'مذكور بالكتالوج إنه لاسلكي.'],
        'xbox-wireless' => ['Connects directly to compatible Xbox consoles wirelessly.', 'يتصل لاسلكيًا مباشرة بأجهزة Xbox المتوافقة.'],
        'bluetooth' => ['Bluetooth is documented.', 'دعم Bluetooth موثّق.'],
    ];

    public static function read(string $question): array
    {
        $text = strtr($question, array_combine(
            preg_split('//u', '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', -1, PREG_SPLIT_NO_EMPTY),
            str_split('01234567890123456789'),
        ));
        $text = str_replace('ـ', '', $text);
        $platform = self::platform($text);
        $type = null;
        $position = PHP_INT_MAX;
        foreach ([
            'Headset' => '/\b(?:headsets?|headphones?|earphones?)\b|سماع(?:ة|ه|ات)|هيد\s?(?:سيت|ست|فون)/iu',
            'Controller' => '/\b(?:controllers?|gamepads?|joy[- ]?cons?)\b|كنترولر|يدات|(?:^|\s)(?:ال)?يد(?:\s|$)/iu',
            'Dock' => '/\b(?:docks?|docking stations?)\b|قاعدة شحن/iu',
            'Case' => '/\b(?:cases?|carrying bags?)\b|حقيبة|شنطة|جراب/iu',
            'Keyboard' => '/\bkeyboards?\b|كيبورد|لوحة مفاتيح/iu',
            'Mouse' => '/\b(?:mouse|mice)\b|ماوس/iu',
            'Microphone' => '/\b(?:microphones?|mics?)\b|ميكروفون|مايك/iu',
        ] as $candidate => $pattern) {
            if (preg_match($pattern, $text, $match, PREG_OFFSET_CAPTURE) && $match[0][1] < $position) {
                [$type, $position] = [$candidate, $match[0][1]];
            }
        }

        $feature = match (true) {
            (bool) preg_match('/\bsplit[\s-]*screen\b|شاشة منقسمة|تقسيم الشاشة/iu', $text) => 'split-screen',
            (bool) preg_match('/\b(?:couch co[\s-]?op|local multiplayer|same screen)\b|نفس الشاشة|لعب محلي/iu', $text) => 'local-multiplayer',
            (bool) preg_match('/\b(?:digital only|digital edition|disc[\s-]*free|no disc drive|without (?:a )?disc drive)\b|نسخة رقمية|بدون أ?قراص|بدون قرص/iu', $text) => 'digital-only',
            (bool) preg_match('/\b(?:disc drive|physical (?:games|discs)|buy discs|play discs)\b|نسخة الأقراص|أشتري أقراص|العاب على اقراص/iu', $text) => 'disc',
            (bool) preg_match('/\bbluetooth\b|بلوتوث/iu', $text) => 'bluetooth',
            (bool) preg_match('/\bwireless\b|لاسلكي|بدون أسلاك|بدون اسلاك/iu', $text) => 'wireless',
            default => null,
        };
        if ($feature === 'wireless' && str_starts_with($platform ?? '', 'Xbox')) {
            $feature = 'xbox-wireless';
        }

        $category = match (true) {
            $type !== null => 'accessories',
            in_array($feature, ['local-multiplayer', 'split-screen'], true) || preg_match('/\b(?:games?|video games?)\b|لعبة|العاب|ألعاب/iu', $text) => 'games',
            in_array($feature, ['disc', 'digital-only'], true) || preg_match('/\bconsoles?\b|جهاز/iu', $text) => 'gaming-devices',
            (bool) preg_match('/\baccessories\b|[اأإ]كسسوارات|اكسسوار|ملحقات/iu', $text) => 'accessories',
            default => null,
        };
        $amount = [];
        preg_match('/(?:\b(?:under|below|up to|max(?:imum)?|budget(?: of)?)\b|ميزانيتي|بحدود|معي|تحت|[أا]قل من)\s*(?:is\s+)?(?:jod\s*)?(\d+(?:\.\d+)?)(?!\d)|(\d+(?:\.\d+)?)\s*(?:jod\b|dinars?\b|دينار|دنانير)/iu', $text, $amount);
        $budget = $amount ? (float) (($amount[1] ?? '') !== '' ? $amount[1] : $amount[2]) : null;
        if ($budget === null && preg_match('/^(?:طيب\s+)?(?:و?[اإ]ذا|what if|how about)\s+(\d+(?:\.\d+)?)\s*[?؟]?$/iu', $text, $amount)) {
            $budget = (float) $amount[1];
        }

        return compact('platform', 'type', 'category', 'feature', 'budget');
    }

    private static function platform(string $text): ?string
    {
        $first = null;
        $position = PHP_INT_MAX;
        foreach (self::PLATFORMS as $platform => $pattern) {
            if (preg_match($pattern, $text, $match, PREG_OFFSET_CAPTURE) && $match[0][1] < $position) {
                [$first, $position] = [$platform, $match[0][1]];
            }
        }

        return $first;
    }

    public static function supportsPlatform(array $product, ?string $platform): bool
    {
        if ($platform === null) {
            return true;
        }

        $text = $product['platform'] ?? '';
        if ($product['category'] === 'gaming-devices') {
            $text .= ' '.$product['name'];
        }

        return (bool) preg_match(self::PLATFORMS[$platform], $text);
    }

    public static function features(Product $product): array
    {
        $description = strip_tags($product->description ?? '');
        $features = [];
        // Verified for these catalog editions in the official PlayStation product documentation.
        if (in_array($product->sku, ['GC-CATALOG-GT7', 'GC-CATALOG-SACKBOY'], true)
            || preg_match('/\b(?:supports? local (?:multiplayer|co-op)|local co-op included)\b/i', $description)) {
            $features[] = 'local-multiplayer';
        }
        if ($product->sku === 'GC-CATALOG-GT7' || preg_match('/\bsupports? split[\s-]*screen\b/i', $description)) {
            $features[] = 'split-screen';
        }
        if (preg_match('/\b(?:no disc drive|all[\s-]digital|without (?:a )?disc drive)\b/i', $description)) {
            $features[] = 'digital-only';
        } elseif (preg_match('/\b(?:with (?:a |an )?disc drive|disc[\s-]drive console)\b/i', $description)) {
            $features[] = 'disc';
        }
        if ($product->category?->slug === 'accessories'
            && preg_match('/\bwireless (?:headset|controller|gamepad)\b/i', $product->name.' '.$description)) {
            $features[] = 'wireless';
        }
        if (in_array('wireless', $features, true)
            && preg_match('/\b(?:pairs? directly with (?:compatible )?xbox|connects? directly to (?:compatible )?xbox|supports? xbox wireless)\b/i', $description)) {
            $features[] = 'xbox-wireless';
        }
        if (preg_match('/\b(?:bluetooth supports|supports bluetooth|with bluetooth|via bluetooth)\b/i', $description)) {
            $features[] = 'bluetooth';
        }

        return $features;
    }

    public static function featureText(string $feature, bool $arabic): string
    {
        return self::FEATURES[$feature][$arabic ? 1 : 0];
    }

    public static function localized(string $question): bool
    {
        return (bool) preg_match('/\p{Arabic}/u', $question);
    }
}
