
import re
import unicodedata


def normalize_text(text: str) -> str:
    if not text:
        return ""

    text = unicodedata.normalize("NFKC", text)
    text = text.casefold().strip()
    text = re.sub(r"[.,!?।|;:]+", " ", text)
    text = re.sub(r"\s+", " ", text)

    return text.strip()


def has_phrase(text: str, phrases: list[str]) -> bool:
    for phrase in phrases:
        phrase = normalize_text(phrase)
        pattern = r"(?<!\w)" + re.escape(phrase) + r"(?!\w)"

        if re.search(pattern, text):
            return True

    return False


def classify_intent(text: str) -> str:

    text = normalize_text(text)

    if not text:
        return "UNKNOWN"

    # 1. ADD CUSTOMER
    add_customer_phrases = [
        "customer add karo",
        "customer jodo",
        "naya customer",
        "new customer",
        "add customer",
        "create customer",
        "customer banao",
        "customer register karo",
        "ग्राहक जोड़ो",
        "नया ग्राहक",
        "ग्राहक बनाओ",
    ]

    if has_phrase(text, add_customer_phrases):
        return "ADD_CUSTOMER"

    # 2. CHECK BALANCE
    balance_phrases = [
        "kitna baki", "kitna baaki", "kitna bakaya",
        "kitna udhaar", "kitne paise baki",
        "kitne paise baaki", "balance batao",
        "balance kitna hai", "hisab batao",
        "hisab dikhao", "account batao",
        "outstanding amount", "due amount",
        "how much does he owe", "how much is pending",
        "what is the balance", "show balance",
        "कितना बाकी", "कितना बाकि", "कितना बकाया",
        "कितना उधार", "कितने पैसे बाकी",
        "बैलेंस बताओ", "बैलेंस कितना है",
        "हिसाब बताओ", "हिसाब दिखाओ",
        "कितना देना है", "कितना लेना है",
    ]

    if has_phrase(text, balance_phrases):
        return "CHECK_BALANCE"

    # 3. EXPENSE
    expense_phrases = [
        "kharcha", "kharch", "kharcha hua",
        "kharcha kiya", "paise kharch",
        "bijli ka bill", "dukan ka kharcha",
        "dukaan ka kharcha", "kiraya diya",
        "rent paid", "stock kharida",
        "maal kharida", "samaan kharida",
        "expense", "spent", "electricity bill",
        "shop expense", "business expense",
        "खर्चा", "खर्च", "खर्च हुआ",
        "खर्च किया", "पैसे खर्च",
        "बिजली का बिल", "दुकान का खर्च",
        "किराया दिया", "माल खरीदा",
        "सामान खरीदा", "स्टॉक खरीदा",
    ]

    if has_phrase(text, expense_phrases):
        return "ADD_EXPENSE"

    # 4. REPAYMENT
    repayment_phrases = [
        # Roman Hindi
        "wapas kiya", "wapas kiye",
        "wapas diya", "wapas diye",
        "wapas de diya", "wapas de diye",
        "vapas kiya", "vapas kiye",
        "vapas diya", "vapas diye",
        "vapas de diya", "vapas de diye",
        "vaps kiya", "vaps kiye",
        "vaps diya", "vaps diye",
        "vaps de diya", "vaps de diye",

        "paise wapas kiye", "paise wapas diye",
        "paise wapas de diye",
        "paise lautaye", "lautaya", "lautaye",
        "jama kiya", "jama kiye",
        "payment mila", "payment mil gaya",
        "payment receive hua", "cash mila",
        "cash mil gaya", "mujhe cash mila",
        "mujhe paise mile", "mujhe paise mil gaye",
        "paise mil gaye", "paise aa gaye",
        "paisa aaya", "paisa mil gaya",
        "received payment", "received cash",
        "money received", "got payment",
        "paid me", "paid back", "repaid",
        "returned the money",

        # Hindi
        "पैसे वापस किए", "पैसे वापस किया",
        "वापस किए", "वापस किया",
        "वापस दिए", "वापस दिया",
        "वापस दे दिए", "वापस दे दिया",
        "पैसे वापस दे दिए",
        "जमा किए", "जमा किया",
        "पैसे लौटाए", "लौटाए", "लौटाया",
        "भुगतान मिला", "पेमेंट मिला",
        "कैश मिला", "मुझे कैश मिला",
        "मुझे पैसे मिले", "मुझे पैसे मिल गए",
        "पैसे मिल गए", "पैसे आ गए",
        "रुपये मिले", "रुपए मिले",
    ]

    repayment_patterns = [
        r".+?\s+ne\s+mujhe\s+.+?\s+diye",
        r".+?\s+ne\s+mujhe\s+.+?\s+diya",
        r"mujhe\s+.+?\s+se\s+.+?\s+mila",
        r"mujhe\s+.+?\s+se\s+.+?\s+mile",
        r".+?\s+ने\s+मुझे\s+.+?\s+दिए",
        r".+?\s+ने\s+मुझे\s+.+?\s+दिया",
        r"मुझे\s+.+?\s+से\s+.+?\s+मिला",
        r"मुझे\s+.+?\s+से\s+.+?\s+मिले",
    ]

    if (
        has_phrase(text, repayment_phrases)
        or any(re.search(p, text) for p in repayment_patterns)
    ):
        return "RECORD_REPAYMENT"

    # 5. NEW UDHAAR
    udhaar_phrases = [
        "udhaar liya", "udhaar liye",
        "udhaar mein liya", "udhaar mein liye",
        "udhari mein liya", "credit liya",
        "took credit", "borrowed",
        "bought on credit",
        "उधार लिया", "उधार लिए",
        "उधार में लिया", "उधार में लिए",
        "उधारी में लिया", "क्रेडिट लिया",
    ]

    udhaar_patterns = [
        r".+?\s+ne\s+.+?\s+liye",
        r".+?\s+ne\s+.+?\s+liya",
        r".+?\s+ने\s+.+?\s+लिए",
        r".+?\s+ने\s+.+?\s+लिया",
    ]

    if (
        has_phrase(text, udhaar_phrases)
        or any(re.search(p, text) for p in udhaar_patterns)
    ):
        return "ADD_UDHAAR"

    return "UNKNOWN"
