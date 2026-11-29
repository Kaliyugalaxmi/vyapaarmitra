
import os
from decimal import Decimal
from datetime import datetime, timezone

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import func, case

from sarvamai import SarvamAI

from database import SessionLocal
from models import Customer, LedgerEntry

from intent_parser import classify_intent
from entity_parser import extract_amount
from customer_matcher import match_customer, extract_customer_name

load_dotenv()

app = FastAPI(title="VyapaarMitra API")


# ------------------------------------------
# DATABASE SESSION
# ------------------------------------------

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ------------------------------------------
# HOME / HEALTH
# ------------------------------------------

@app.get("/")
def home():
    return {"message": "VyapaarMitra Backend is running!"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}


# ------------------------------------------
# VOICE TRANSCRIPTION
# ------------------------------------------

@app.post("/voice/transcribe")
def transcribe_voice(audio: UploadFile = File(...)):

    api_key = os.getenv("SARVAM_API_KEY")

    if not api_key:
        raise HTTPException(status_code=500, detail="Sarvam API key not found")

    try:
        client = SarvamAI(api_subscription_key=api_key)

        response = client.speech_to_text.transcribe(
            file=audio.file,
            model="saaras:v4",
            mode="transcribe"
        )

        return {
            "transcript": response.transcript,
            "language": response.language_code
        }

    except Exception as e:
        print("Sarvam Error:", str(e))
        raise HTTPException(
            status_code=502,
            detail="Speech transcription failed"
        )


# ------------------------------------------
# REQUEST MODELS
# ------------------------------------------

class CustomerCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    phone: str | None = Field(default=None, max_length=20)


class LedgerPreviewRequest(BaseModel):
    text: str = Field(min_length=1)


class LedgerConfirmRequest(BaseModel):
    request_id: str
    intent: str
    customer_id: int
    amount: Decimal
    note: str | None = None


# ------------------------------------------
# CUSTOMER CREATION
# ------------------------------------------

@app.post("/customers")
def add_customer(
    customer: CustomerCreate,
    db: Session = Depends(get_db)
):

    name = " ".join(customer.name.split())

    if not name:
        raise HTTPException(status_code=400, detail="Customer name cannot be empty")

    normalized_name = name.casefold()

    existing_customer = db.query(Customer).filter(
        Customer.normalized_name == normalized_name,
        Customer.is_active.is_(True)
    ).first()

    if existing_customer:
        return {
            "message": "Customer already exists",
            "already_exists": True,
            "customer_id": existing_customer.id,
            "name": existing_customer.name,
            "phone": existing_customer.phone
        }

    new_customer = Customer(
        name=name,
        normalized_name=normalized_name,
        phone=(
            customer.phone.strip()
            if customer.phone and customer.phone.strip()
            else None
        )
    )

    try:
        db.add(new_customer)
        db.commit()
        db.refresh(new_customer)

    except Exception as e:
        db.rollback()
        print("Customer creation error:", str(e))
        raise HTTPException(status_code=500, detail="Failed to add customer")

    return {
        "message": "Customer added successfully",
        "already_exists": False,
        "customer_id": new_customer.id,
        "name": new_customer.name,
        "phone": new_customer.phone
    }


# ------------------------------------------
# LEDGER PREVIEW
# ------------------------------------------

@app.post("/ledger/preview")
def ledger_preview(
    request: LedgerPreviewRequest,
    db: Session = Depends(get_db)
):

    text = request.text.strip()

    if not text:
        raise HTTPException(status_code=400, detail="Text cannot be empty")

    intent = classify_intent(text)

    # --------------------------------------
    # STANDALONE CUSTOMER CREATION
    # --------------------------------------

    if intent == "ADD_CUSTOMER":

        customer_name = extract_customer_name(text)

        if not customer_name:
            return {
                "intent": "ADD_CUSTOMER",
                "message": "Customer name could not be identified. Please say the name clearly.",
                "can_add_customer": False,
                "requires_confirmation": False
            }

        existing = match_customer(customer_name, db)

        if existing["status"] == "MATCHED":
            customer = existing["customers"][0]

            return {
                "intent": "ADD_CUSTOMER",
                "customer": customer,
                "already_exists": True,
                "message": "Customer already exists",
                "requires_confirmation": False
            }

        return {
            "intent": "ADD_CUSTOMER",
            "customer_name": customer_name,
            "can_add_customer": True,
            "message": f"Please confirm adding customer {customer_name}",
            "requires_confirmation": True
        }

    if intent == "UNKNOWN":
        return {
            "intent": "UNKNOWN",
            "message": "Could not understand the command",
            "requires_confirmation": False
        }

    # --------------------------------------
    # AMOUNT EXTRACTION
    # --------------------------------------

    amount = extract_amount(text)

    if intent in ["ADD_UDHAAR", "RECORD_REPAYMENT", "ADD_EXPENSE"]:

        if amount is None or amount <= 0:
            return {
                "intent": intent,
                "message": "Please provide a valid amount",
                "requires_confirmation": False
            }

    # --------------------------------------
    # CUSTOMER MATCHING
    # --------------------------------------

    if intent in ["ADD_UDHAAR", "RECORD_REPAYMENT", "CHECK_BALANCE"]:

        customer_result = match_customer(text, db)

        if customer_result["status"] != "MATCHED":

            customer_name = None

            if customer_result["status"] == "NOT_FOUND":
                customer_name = extract_customer_name(text)

            can_add_customer = (
                customer_result["status"] == "NOT_FOUND"
                and customer_name is not None
            )

            return {
                "intent": intent,
                "customer_match": customer_result,
                "customer_name": customer_name,
                "amount": amount,
                "can_add_customer": can_add_customer,
                "message": (
                    f"Customer '{customer_name}' does not exist. Please confirm adding this customer."
                    if can_add_customer
                    else (
                        "Customer name could not be identified."
                        if customer_result["status"] == "NOT_FOUND"
                        else "Multiple customers found. Please select the correct customer."
                    )
                ),
                "requires_confirmation": False
            }

        customer = customer_result["customers"][0]

        return {
            "intent": intent,
            "customer": {
                "customer_id": customer["customer_id"],
                "name": customer["name"]
            },
            "amount": amount,
            "requires_confirmation": intent in [
                "ADD_UDHAAR",
                "RECORD_REPAYMENT"
            ]
        }

    # --------------------------------------
    # EXPENSE PREVIEW
    # --------------------------------------

    if intent == "ADD_EXPENSE":
        return {
            "intent": intent,
            "amount": amount,
            "requires_confirmation": True
        }

    return {
        "intent": intent,
        "message": "Unsupported operation",
        "requires_confirmation": False
    }


# ------------------------------------------
# CONFIRM LEDGER TRANSACTION
# ------------------------------------------

@app.post("/ledger/confirm")
def confirm_ledger(
    request: LedgerConfirmRequest,
    db: Session = Depends(get_db)
):

    if request.intent not in ["ADD_UDHAAR", "RECORD_REPAYMENT"]:
        raise HTTPException(status_code=400, detail="Invalid intent")

    if request.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")

    existing_entry = db.query(LedgerEntry).filter(
        LedgerEntry.request_id == request.request_id
    ).first()

    if existing_entry:
        raise HTTPException(
            status_code=409,
            detail="This request has already been processed"
        )

    customer = db.query(Customer).filter(
        Customer.id == request.customer_id,
        Customer.is_active.is_(True)
    ).first()

    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    balance = db.query(
        func.coalesce(
            func.sum(
                case(
                    (LedgerEntry.entry_type == "UDHAAR", LedgerEntry.amount),
                    (LedgerEntry.entry_type == "REPAYMENT", -LedgerEntry.amount),
                    else_=0
                )
            ),
            0
        )
    ).filter(
        LedgerEntry.customer_id == customer.id,
        LedgerEntry.status == "CONFIRMED"
    ).scalar()

    balance = Decimal(str(balance))

    if request.intent == "RECORD_REPAYMENT":

        if balance <= 0:
            raise HTTPException(
                status_code=400,
                detail="No outstanding udhaar to repay"
            )

        if request.amount > balance:
            raise HTTPException(
                status_code=400,
                detail=f"Repayment exceeds outstanding balance of Rs. {balance}"
            )

    entry_type = (
        "UDHAAR"
        if request.intent == "ADD_UDHAAR"
        else "REPAYMENT"
    )

    new_entry = LedgerEntry(
        request_id=request.request_id,
        customer_id=customer.id,
        entry_type=entry_type,
        amount=request.amount,
        status="CONFIRMED",
        note=request.note,
        confirmed_at=datetime.now(timezone.utc)
    )

    try:
        db.add(new_entry)
        db.commit()
        db.refresh(new_entry)

    except Exception as e:
        db.rollback()
        print("Ledger save error:", str(e))
        raise HTTPException(status_code=500, detail="Failed to save ledger entry")

    new_balance = (
        balance + request.amount
        if entry_type == "UDHAAR"
        else balance - request.amount
    )

    return {
        "message": "Entry confirmed and saved",
        "entry_id": new_entry.id,
        "customer_id": customer.id,
        "customer_name": customer.name,
        "entry_type": entry_type,
        "amount": str(request.amount),
        "previous_balance": str(balance),
        "new_balance": str(new_balance),
        "status": "CONFIRMED"
    }


# ------------------------------------------
# GET CUSTOMERS WITH BALANCE
# ------------------------------------------

@app.get("/customers")
def get_customers(db: Session = Depends(get_db)):

    results = (
        db.query(
            Customer.id,
            Customer.name,
            Customer.phone,
            func.coalesce(
                func.sum(
                    case(
                        (LedgerEntry.entry_type == "UDHAAR", LedgerEntry.amount),
                        (LedgerEntry.entry_type == "REPAYMENT", -LedgerEntry.amount),
                        else_=0
                    )
                ),
                0
            ).label("balance")
        )
        .outerjoin(
            LedgerEntry,
            (LedgerEntry.customer_id == Customer.id)
            & (LedgerEntry.status == "CONFIRMED")
        )
        .filter(Customer.is_active.is_(True))
        .group_by(Customer.id, Customer.name, Customer.phone)
        .order_by(Customer.name)
        .all()
    )

    return {
        "customers": [
            {
                "customer_id": row.id,
                "name": row.name,
                "phone": row.phone,
                "balance": str(row.balance)
            }
            for row in results
        ],
        "total_customers": len(results)
    }


# ------------------------------------------
# GET LEDGER HISTORY
# ------------------------------------------

@app.get("/ledger")
def get_ledger(
    customer_id: int | None = None,
    db: Session = Depends(get_db)
):

    query = (
        db.query(LedgerEntry, Customer.name)
        .join(Customer, LedgerEntry.customer_id == Customer.id)
        .filter(LedgerEntry.status == "CONFIRMED")
    )

    if customer_id is not None:
        query = query.filter(LedgerEntry.customer_id == customer_id)

    entries = query.order_by(LedgerEntry.created_at.desc()).all()

    return {
        "entries": [
            {
                "entry_id": entry.id,
                "customer_id": entry.customer_id,
                "customer_name": customer_name,
                "entry_type": entry.entry_type,
                "amount": str(entry.amount),
                "note": entry.note,
                "created_at": (
                    entry.created_at.isoformat()
                    if entry.created_at else None
                )
            }
            for entry, customer_name in entries
        ]
    }


# ------------------------------------------
# DASHBOARD SUMMARY
# ------------------------------------------

@app.get("/dashboard/summary")
def dashboard_summary(db: Session = Depends(get_db)):

    customer_rows = (
        db.query(
            Customer.id,
            func.coalesce(
                func.sum(
                    case(
                        (LedgerEntry.entry_type == "UDHAAR", LedgerEntry.amount),
                        (LedgerEntry.entry_type == "REPAYMENT", -LedgerEntry.amount),
                        else_=0
                    )
                ),
                0
            ).label("balance")
        )
        .outerjoin(
            LedgerEntry,
            (LedgerEntry.customer_id == Customer.id)
            & (LedgerEntry.status == "CONFIRMED")
        )
        .filter(Customer.is_active.is_(True))
        .group_by(Customer.id)
        .all()
    )

    total_outstanding = sum(
        (
            Decimal(str(row.balance))
            for row in customer_rows
            if Decimal(str(row.balance)) > 0
        ),
        Decimal("0")
    )

    recent_entries = (
        db.query(LedgerEntry, Customer.name)
        .join(Customer, LedgerEntry.customer_id == Customer.id)
        .filter(LedgerEntry.status == "CONFIRMED")
        .order_by(LedgerEntry.created_at.desc())
        .limit(5)
        .all()
    )

    return {
        "total_customers": len(customer_rows),
        "total_outstanding": str(total_outstanding),
        "recent_transactions": [
            {
                "entry_id": entry.id,
                "customer_name": customer_name,
                "entry_type": entry.entry_type,
                "amount": str(entry.amount),
                "created_at": (
                    entry.created_at.isoformat()
                    if entry.created_at else None
                )
            }
            for entry, customer_name in recent_entries
        ]
    }
