
import re
import unicodedata

from sqlalchemy.orm import Session
from models import Customer


def normalize_name(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = text.casefold().strip()
    text = re.sub(r"[.,!?।|;:]+", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def extract_customer_name(text: str):

    if not text:
        return None

    text = normalize_name(text)

    patterns = [
        # Hindi: रमेश ने 200 रुपये उधार लिए
        r"^\s*(.+?)\s+ने(?=\s|$)",

        # Hindi: रमेश को 500 रुपये दिए
        r"^\s*(.+?)\s+को(?=\s|$)",

        # Hindi: मुझे रमेश से 500 रुपये मिले
        r"मुझे\s+(.+?)\s+से(?=\s|$)",

        # Hindi: रमेश से 500 रुपये मिले
        r"^\s*(.+?)\s+से(?=\s|$)",

        # Hindi: रमेश का कितना बाकी है
        r"^\s*(.+?)\s+(?:का|की|के)\s+",

        # Roman Hindi
        r"^\s*(.+?)\s+ne(?=\s|$)",
        r"^\s*(.+?)\s+ko(?=\s|$)",
        r"\bmujhe\s+(.+?)\s+se(?=\s|$)",
        r"^\s*(.+?)\s+se(?=\s|$)",
        r"^\s*(.+?)\s+(?:ka|ki|ke)\s+",

        # English
        r"^\s*(.+?)\s+(?:gave|paid|borrowed|took|owes)\b",
        r"\b(?:how much does|balance of)\s+(.+?)\s+(?:owe|have|is)\b",
    ]

    ignored_names = {
        "mujhe", "maine", "main", "hum",
        "mere", "mera", "meri", "customer",
        "the customer", "i", "me", "he",
        "she", "they",
    }

    for pattern in patterns:

        match = re.search(pattern, text, re.IGNORECASE)

        if not match:
            continue

        name = match.group(1).strip()

        name = re.sub(
            r"^(mujhe|maine|main|mere|mera|meri|i|me)\s+",
            "",
            name,
            flags=re.IGNORECASE
        ).strip()

        if (
            1 < len(name) <= 100
            and not any(char.isdigit() for char in name)
            and name not in ignored_names
        ):
            return name

    return None


def match_customer(text: str, db: Session):

    normalized_text = normalize_name(text)

    customers = (
        db.query(Customer)
        .filter(Customer.is_active.is_(True))
        .all()
    )

    matches = []

    for customer in customers:

        name = normalize_name(
            customer.normalized_name or customer.name
        )

        if not name:
            continue

        pattern = r"(?<!\w)" + re.escape(name) + r"(?!\w)"

        if re.search(pattern, normalized_text):
            matches.append({
                "customer_id": customer.id,
                "name": customer.name,
                "phone": customer.phone
            })

    if len(matches) == 0:
        return {"status": "NOT_FOUND", "customers": []}

    if len(matches) == 1:
        return {"status": "MATCHED", "customers": matches}

    return {"status": "MULTIPLE_MATCHES", "customers": matches}
