# VyapaarMitra 🎙️
### Voice-First Business Assistant for Small Merchants

**Making everyday business record-keeping simpler through voice-based AI.**

VyapaarMitra is a voice-first mobile application designed to help small and local shopkeepers interact with their business records using simple voice commands in Hindi and English.

Instead of relying entirely on manual typing and complicated forms, merchants can speak naturally. The application converts speech into text, identifies the intended action, extracts relevant information, and prepares the request for review.

Our goal is to reduce the effort involved in everyday business record-keeping and make digital tools more accessible to small merchants.

---

## 📌 Problem Statement

Small shopkeepers often manage their daily business activities using notebooks, memory, or informal records.

This creates several challenges:

- **Manual record-keeping:** Writing down every transaction takes time.
- **Difficulty tracking udhaar:** Remembering customer credit and outstanding amounts can become difficult.
- **Language barriers:** Many merchants are more comfortable speaking in their local language than using text-based applications.
- **Complex applications:** Traditional digital business tools can require multiple steps and manual data entry.
- **Lack of convenience:** Shopkeepers managing their stores alone may not have enough time to maintain detailed records.

There is a need for a simple and accessible way for merchants to interact with their business information.

---

## 💡 Our Solution

VyapaarMitra introduces a voice-first approach to business record-keeping.

A merchant can speak a command naturally in Hindi or English. The application processes the recorded audio and converts it into text using Sarvam AI.

The backend then analyzes the transcribed text to identify the intended action, customer name, and transaction amount.

For example:

| Voice Command | Intended Action |
|---|---|
| Ramesh ne 500 rupaye udhaar liye | Add customer credit |
| Ramesh ne 200 rupaye wapas kiye | Record repayment |
| Ramesh ka kitna udhaar baaki hai? | Check customer balance |
| Aaj ka 300 rupaye ka kharcha add karo | Add expense |

The application uses transaction understanding and preview-based confirmation to help reduce incorrect entries.

**Our approach: Speak naturally, review the details, and confirm the transaction.**

---

## ✨ Implemented Features

### 1. Voice Recording
- Record voice commands directly through the mobile application.
- Capture audio using Expo Audio.
- Upload recorded audio to the backend for processing.

### 2. Hindi and English Speech-to-Text
- Convert recorded speech into text using Sarvam AI Saaras.
- Support Hindi and English voice input.
- Process the transcribed text through the backend.

### 3. Intent Classification
- Identify the purpose of a voice command.
- Use rule-based intent classification.
- Recognize supported transaction-related intents.

### 4. Entity Extraction
- Extract transaction amounts from spoken commands.
- Identify customer names from transcribed text.
- Normalize text to improve processing consistency.

### 5. Transaction Processing
- Prepare transaction details from recognized voice commands.
- Display a preview for merchant review.
- Require confirmation before saving supported transactions.

### 6. Backend and Database
- Process application requests through FastAPI.
- Use SQLAlchemy for database operations.
- Store supported business records in PostgreSQL.

---

## ⚙️ How It Works

```text
       Merchant
           |
           | Speaks a Command
           v
   React Native App
        (Expo)
           |
           | Audio Upload
           v
     FastAPI Backend
           |
           v
       Sarvam AI
     Speech-to-Text
           |
           v
    Transcribed Text
           |
           v
  Intent Classification
           |
           v
    Entity Extraction
     (Name and Amount)
           |
           v
   Transaction Preview
           |
           v
  Merchant Confirmation
           |
           v
    Database Operations
           |
           v
       PostgreSQL
```

---

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Mobile Application | React Native |
| Mobile Framework | Expo |
| Programming Language | TypeScript |
| Backend Language | Python |
| Backend Framework | FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Speech-to-Text | Sarvam AI Saaras |
| Audio Recording | Expo Audio |
| API Communication | REST APIs |
| Version Control | Git and GitHub |

---

## 📂 Project Structure

```text
vyapaarmitra-mobile/
│
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── intent_parser.py
│   ├── entity_parser.py
│   ├── customer_matcher.py
│   ├── requirements.txt
│   └── .env
│
├── src/
│   └── app/
│       └── ...
│
├── assets/
│
├── package.json
├── app.json
└── README.md
```

*This is a simplified overview of the main project structure.*

---

## 🚀 Getting Started

Follow these steps to run VyapaarMitra locally.

### Prerequisites

Make sure you have installed:

- Node.js and npm
- Python 3.12 or later
- PostgreSQL
- Git
- Expo Go or a supported Android development environment

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd vyapaarmitra-mobile
```

### 2. Install Mobile Dependencies

```bash
npm install
```

### 3. Set Up the Backend

Open a terminal inside the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install the required Python packages:

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file inside the `backend` directory.

Add your configuration:

```env
DATABASE_URL=your_postgresql_connection_string
SARVAM_API_KEY=your_sarvam_api_key
```

Replace the placeholder values with your actual credentials.

**Security:** Never upload API keys, database passwords, or `.env` files to GitHub.

### 5. Configure PostgreSQL

Create a PostgreSQL database for the project.

```sql
CREATE DATABASE vyapaarmitra;
```

Make sure the database connection string in `.env` points to this database.

Initialize the database using the project's database setup.

### 6. Start the Backend Server

From the backend directory:

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

The backend API will be available at:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### 7. Start the Mobile Application

Open another terminal in the project root:

```bash
npx expo start
```

Scan the QR code using Expo Go or run the app in a supported development environment.

---

## 🔮 Future Scope

VyapaarMitra can be extended with additional capabilities to support small merchants:

- **Regional Language Support:** Add Marathi and more Indian languages.
- **UPI Integration:** Explore transaction matching with merchant consent.
- **Business Insights:** Provide simple summaries of business activity.
- **Expense Management:** Improve expense recording and tracking.
- **Payment Reminders:** Help merchants follow up on outstanding customer credit.
- **Supplier Management:** Support supplier credit and payment records.
- **Improved Voice Understanding:** Enhance recognition of different accents, pronunciations, and natural speech patterns.

These are planned enhancements and are not claimed as completed features.

---

## 🎯 Project Vision

VyapaarMitra aims to make business record-keeping more accessible for small and local merchants.

Rather than expecting shopkeepers to adapt to complicated software, we want technology to adapt to the way they naturally communicate.

By combining voice interaction, speech recognition, and backend transaction processing, VyapaarMitra takes a step toward simpler digital business management.

---

## 🏆 Hackathon

**Paytm Build for India AI Hackathon – 2026**

| Detail | Information |
|---|---|
| Project | VyapaarMitra |
| Team | UNSUPERVISED |
| Track | Merchant Growth AI |
| Location | Mumbai, India |

---

## 👥 Team

**Team UNSUPERVISED**

Built as part of the Paytm Build for India AI Hackathon 2026.

---

## 📄 License

This project was developed as part of the Paytm Build for India AI Hackathon. License details will be added when finalized.
