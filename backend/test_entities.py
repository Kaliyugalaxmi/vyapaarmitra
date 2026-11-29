
from entity_parser import extract_amount

sentences = [
    "Ramesh ko 500 rupaye udhaar diya",
    "Ramesh ne 200 rupaye wapas diye",
    "Ramesh ko paanch sau rupaye udhaar diya",
    "Ramesh ne do sau rupaye wapas diye"
]

for sentence in sentences:
    print(sentence)
    print("Amount:", extract_amount(sentence))
    print("----------------")
