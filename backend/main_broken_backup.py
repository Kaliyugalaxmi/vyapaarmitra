
import re
import unicodedata


def classify_intent(text: str):
    text = unicodedata.normalize("NFC", text).lower().strip()
    text = re.sub(r"[.,!?।॥]", " ", text)
    text = re.sub(r"\s+", " ", text)

    # Balance inquiry
    balance_words = [
        "kitna baki", "kitna baaki", "balance batao",
        "kitna udhaar", "hisab batao",
        "बैलेंस बताओ", "कितना बाकी", "कितना बकाया",
        "कितना उधार", "हिसाब बताओ", "कितने पैसे बाकी हैं"
    ]

    # Repayment
    repayment_words = [
        "wapas kiye", "wapas kiya", "wapas diya",
        "wapas diye", "paise wapas kiye",
        "paise wapas diye", "jama kiye", "jama kiya",
        "payment kiya", "paise lautaye", "lautaye",
        "lautaya", "chuka diya", "chuka diye",
        "paid back", "repaid", "returned the money",
        "paid me", "made a payment",
        "पैसे वापस किए", "पैसे वापस किया",
        "वापस किए", "वापस किया", "वापस दिया",
        "वापस दिए", "जमा किए", "जमा किया",
        "पैसे लौटाए", "लौटाया", "चुका दिया",
        "चुका दिए", "भुगतान किया", "पेमेंट किया"
    ]

    # Expenses
    expense_words = [
        "kharcha", "bijli ka bill", "dukan ka kharcha",
        "stock kharida", "maal kharida", "expense",
        "spent", "electricity bill", "shop expense",
        "खर्चा", "खर्च", "बिजली का बिल",
        "दुकान का खर्चा", "माल खरीदा", "स्टॉक खरीदा"
    ]

    # New credit / Udhaar
    udhaar_words = [
        "udhaar diya", "udhaar liya", "udhaar liye",
        "udhaar mein liye", "udhaar mein liya",
        "khate mein likho", "baaki mein diya",
        "credit given", "took credit", "bought on credit",
        "उधार दिया", "उधार लिया", "उधार लिए",
        "उधार में लिया", "उधार में लिए",
        "उधारी में लिया", "खाते में लिखो",
        "बाकी में दिया"
    ]

    if any(word in text for word in balance_words):
        return "CHECK_BALANCE"

    if any(word in text for word in repayment_words):
        return "RECORD_REPAYMENT"

    if any(word in text for word in expense_words):
        return "ADD_EXPENSE"

    if any(word in text for word in udhaar_words):
        return "ADD_UDHAAR"

    return "UNKNOWN"
