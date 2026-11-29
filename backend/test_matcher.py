
from database import SessionLocal
from customer_matcher import match_customer

db = SessionLocal()

try:
    sentences = [
        "Ramesh ko 500 rupaye udhaar diya",
        "Suresh ne 200 rupaye wapas diye"
    ]

    for sentence in sentences:
        print("Sentence:", sentence)
        print("Result:", match_customer(sentence, db))
        print("---------------------")

finally:
    db.close()
