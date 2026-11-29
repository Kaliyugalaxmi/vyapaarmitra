
from intent_parser import classify_intent

test_sentences = [
    "Ramesh ko 500 rupaye ka udhaar diya",
    "Ramesh ne 200 rupaye wapas diye",
    "Ramesh ka kitna udhaar baaki hai",
    "Dukaan ka 1000 rupaye kharcha hua",
    "Aaj mausam achha hai"
]

for sentence in test_sentences:
    result = classify_intent(sentence)

    print("Sentence:", sentence)
    print("Intent:", result)
    print("---------------------")
