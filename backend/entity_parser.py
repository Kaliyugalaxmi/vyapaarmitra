
import re
import unicodedata


DEVANAGARI_DIGITS = str.maketrans(
    "०१२३४५६७८९",
    "0123456789"
)


NUMBER_WORDS = {
    # Roman Hindi
    "ek": 1,
    "do": 2,
    "teen": 3,
    "char": 4,
    "chaar": 4,
    "paanch": 5,
    "panch": 5,
    "che": 6,
    "chhe": 6,
    "chhah": 6,
    "saat": 7,
    "aath": 8,
    "nau": 9,
    "das": 10,
    "gyarah": 11,
    "barah": 12,
    "terah": 13,
    "chaudah": 14,
    "pandrah": 15,
    "solah": 16,
    "satrah": 17,
    "atharah": 18,
    "unnis": 19,
    "bees": 20,
    "ikkees": 21,
    "baees": 22,
    "teis": 23,
    "chaubis": 24,
    "pachis": 25,
    "tees": 30,
    "paintis": 35,
    "chaalis": 40,
    "pachaas": 50,
    "saath": 60,
    "sattar": 70,
    "assi": 80,
    "nabbe": 90,
    "sau": 100,
    "hazaar": 1000,
    "hazar": 1000,
    "lakh": 100000,
    "lac": 100000,

    "dedh": 1.5,
    "dhai": 2.5,
    "sawa": 1.25,

    # Devanagari Hindi
    "एक": 1,
    "दो": 2,
    "तीन": 3,
    "चार": 4,
    "पांच": 5,
    "पाँच": 5,
    "छह": 6,
    "छः": 6,
    "छह": 6,
    "सात": 7,
    "आठ": 8,
    "नौ": 9,
    "दस": 10,
    "ग्यारह": 11,
    "बारह": 12,
    "तेरह": 13,
    "चौदह": 14,
    "पंद्रह": 15,
    "सोलह": 16,
    "सत्रह": 17,
    "अठारह": 18,
    "उन्नीस": 19,
    "बीस": 20,
    "इक्कीस": 21,
    "बाईस": 22,
    "तेईस": 23,
    "चौबीस": 24,
    "पच्चीस": 25,
    "तीस": 30,
    "पैंतीस": 35,
    "चालीस": 40,
    "पचास": 50,
    "साठ": 60,
    "सत्तर": 70,
    "अस्सी": 80,
    "नब्बे": 90,
    "सौ": 100,
    "हजार": 1000,
    "हज़ार": 1000,
    "लाख": 100000,

    "डेढ़": 1.5,
    "ढाई": 2.5,
    "सवा": 1.25,
}


def parse_number_words(words):
    total = 0
    current = 0
    found = False

    for word in words:

        if word not in NUMBER_WORDS:
            break

        found = True
        value = NUMBER_WORDS[word]

        if value == 100:
            current = max(current, 1) * 100

        elif value == 1000:
            total += max(current, 1) * 1000
            current = 0

        elif value == 100000:
            total += max(current, 1) * 100000
            current = 0

        else:
            current += value

    if not found:
        return None

    return total + current


def extract_amount(text: str):

    if not text:
        return None

    text = unicodedata.normalize("NFKC", text)
    text = text.casefold().translate(DEVANAGARI_DIGITS)

    # First check numeric amount: 500, 1,500, 250.50
    numeric_match = re.search(
        r"(?<!\w)\d[\d,]*(?:\.\d{1,2})?(?!\w)",
        text
    )

    if numeric_match:
        try:
            return float(
                numeric_match.group().replace(",", "")
            )
        except ValueError:
            return None

    # Tokenize Hindi and Roman Hindi words.
    words = re.findall(
        r"[a-zA-Z\u0900-\u097F]+",
        text
    )

    # Find number phrase anywhere in the sentence.
    for index, word in enumerate(words):

        if word not in NUMBER_WORDS:
            continue

        result = parse_number_words(words[index:])

        if result is not None:
            return float(result)

    return None
