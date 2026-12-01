
from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from PyPDF2 import PdfReader
from docx import Document
from io import BytesIO
from datetime import datetime
import sqlite3
import os
import re

app = Flask(__name__)
CORS(app)
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024

DATABASE = os.path.join(os.path.dirname(__file__), "talentsphere.db")


# DATABASE CONNECTION
def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


# DATABASE INITIALIZATION
def init_db():
    conn = get_db()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    """)

    conn.execute("""
        CREATE TABLE IF NOT EXISTS resume_analyses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            filename TEXT,
            score INTEGER,
            word_count INTEGER,
            skills TEXT,
            sections TEXT,
            suggestions TEXT,
            created_at TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)

    conn.commit()
    conn.close()


# HOME
@app.route("/")
def home():
    return jsonify({"message": "Welcome to TalentSphere API!"})


# HEALTH CHECK
@app.route("/api/health")
def health():
    return jsonify({
        "status": "success",
        "message": "TalentSphere backend is working!"
    })


# REGISTER
@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:
        return jsonify({"message": "All fields are required."}), 400

    if len(password) < 6:
        return jsonify({
            "message": "Password must contain at least 6 characters."
        }), 400

    conn = get_db()

    try:
        conn.execute(
            "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
            (name, email, generate_password_hash(password))
        )
        conn.commit()

        return jsonify({"message": "Registration successful!"}), 201

    except sqlite3.IntegrityError:
        return jsonify({"message": "Email already registered."}), 409

    finally:
        conn.close()


# LOGIN
@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "message": "Email and password are required."
        }), 400

    conn = get_db()
    user = conn.execute(
        "SELECT * FROM users WHERE email = ?",
        (email,)
    ).fetchone()
    conn.close()

    if user and check_password_hash(user["password"], password):
        return jsonify({
            "message": "Login successful!",
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"]
            }
        })

    return jsonify({"message": "Invalid email or password."}), 401


# EXTRACT RESUME TEXT
def extract_resume_text(file, extension):
    content = file.read()

    if extension == ".pdf":
        reader = PdfReader(BytesIO(content))

        if reader.is_encrypted:
            raise ValueError("Upload an unlocked PDF.")

        return "\n".join(
            page.extract_text() or "" for page in reader.pages
        )

    document = Document(BytesIO(content))

    text = "\n".join(
        paragraph.text for paragraph in document.paragraphs
    )

    for table in document.tables:
        for row in table.rows:
            text += "\n" + " ".join(
                cell.text for cell in row.cells
            )

    return text


# RESUME ANALYSIS
def analyze_resume_text(resume_text):
    text = resume_text.lower()

    skills_list = [
        "python", "java", "c++", "javascript", "html", "css",
        "sql", "mysql", "machine learning", "deep learning",
        "data analysis", "pandas", "numpy", "scikit-learn",
        "flask", "django", "react", "git", "excel", "power bi",
        "communication", "problem solving", "c", "c#",
        "statistics", "data visualization", "aws", "azure",
        "tensorflow", "pytorch", "linux", "mongodb"
    ]

    skills = [
        skill for skill in skills_list
        if re.search(
            r"(?<![a-z0-9])" + re.escape(skill) + r"(?![a-z0-9])",
            text
        )
    ]

    sections = {
        "Education": ["education", "academic"],
        "Experience": ["experience", "internship", "employment"],
        "Projects": ["projects", "project"],
        "Skills": ["skills", "technical skills"],
        "Certifications": ["certifications", "certificates"]
    }

    found_sections = [
        name for name, words in sections.items()
        if any(word in text for word in words)
    ]

    missing_sections = [
        name for name in sections if name not in found_sections
    ]

    word_count = len(resume_text.split())
    suggestions = []

    email_found = bool(
        re.search(r"[\w.+-]+@[\w-]+\.[\w.-]+", resume_text)
    )

    phone_found = bool(
        re.search(r"(\+?\d[\d\s().-]{7,}\d)", resume_text)
    )

    if not email_found:
        suggestions.append("Add your professional email address.")

    if not phone_found:
        suggestions.append("Add your contact number.")

    if "Skills" not in found_sections:
        suggestions.append("Add a clear technical skills section.")

    for section in missing_sections:
        suggestions.append("Consider adding a " + section + " section.")

    if word_count < 100:
        suggestions.append(
            "Your resume appears short. Add relevant details."
        )

    if word_count > 900:
        suggestions.append(
            "Consider making your resume more concise."
        )

    if "Projects" not in found_sections:
        suggestions.append(
            "Include practical projects to demonstrate your abilities."
        )

    if not suggestions:
        suggestions.append(
            "Good start! Review your resume for accuracy and consistency."
        )

    score = min(
        100,
        len(found_sections) * 10
        + min(len(skills) * 4, 40)
        + (10 if word_count >= 100 else 0)
        + (10 if email_found else 0)
        + (5 if phone_found else 0)
        + (5 if "Projects" in found_sections else 0)
    )

    return {
        "score": score,
        "word_count": word_count,
        "skills": skills,
        "sections": found_sections,
        "missing_sections": missing_sections,
        "suggestions": suggestions
    }


# ANALYZE AND SAVE RESUME
@app.route("/api/analyze-resume", methods=["POST"])
def analyze_resume():
    if "resume" not in request.files:
        return jsonify({"message": "Please select a resume."}), 400

    file = request.files["resume"]

    if not file.filename:
        return jsonify({"message": "Please select a file."}), 400

    extension = os.path.splitext(file.filename)[1].lower()

    if extension not in [".pdf", ".docx"]:
        return jsonify({
            "message": "Upload a PDF or DOCX file."
        }), 400

    try:
        resume_text = extract_resume_text(file, extension)

        if not resume_text.strip():
            return jsonify({
                "message": "No readable text found in this document."
            }), 400

        result = analyze_resume_text(resume_text)

        # Save analysis when a valid logged-in user ID is provided.
        user_id = request.form.get("user_id")

        if user_id:
            try:
                user_id = int(user_id)
            except (ValueError, TypeError):
                return jsonify({"message": "Invalid user ID."}), 400

            conn = get_db()

            user = conn.execute(
                "SELECT id FROM users WHERE id = ?",
                (user_id,)
            ).fetchone()

            if not user:
                conn.close()
                return jsonify({"message": "User not found. Please log in again."}), 404

            conn.execute("""
                INSERT INTO resume_analyses
                (user_id, filename, score, word_count, skills,
                 sections, suggestions, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                user_id,
                os.path.basename(file.filename),
                result["score"],
                result["word_count"],
                ", ".join(result["skills"]),
                ", ".join(result["sections"]),
                " | ".join(result["suggestions"]),
                datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            ))

            conn.commit()
            conn.close()

        return jsonify({
            "message": "Resume analyzed successfully!",
            **result
        })

    except ValueError as error:
        return jsonify({"message": str(error)}), 400

    except Exception:
        app.logger.exception("Resume analysis failed")
        return jsonify({
            "message": "Unable to read this file. Please check your document."
        }), 400


# DASHBOARD STATISTICS AND RESUME HISTORY
@app.route("/api/dashboard/<int:user_id>", methods=["GET"])
def dashboard_data(user_id):
    conn = get_db()

    user = conn.execute(
        "SELECT id, name, email FROM users WHERE id = ?",
        (user_id,)
    ).fetchone()

    if not user:
        conn.close()
        return jsonify({"message": "User not found."}), 404

    stats = conn.execute("""
        SELECT
            COUNT(*) AS total_analyses,
            COALESCE(ROUND(AVG(score)), 0) AS average_score,
            COALESCE(MAX(score), 0) AS best_score
        FROM resume_analyses
        WHERE user_id = ?
    """, (user_id,)).fetchone()

    history = conn.execute("""
        SELECT id, filename, score, word_count, skills,
               sections, suggestions, created_at
        FROM resume_analyses
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT 10
    """, (user_id,)).fetchall()

    conn.close()

    return jsonify({
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"]
        },
        "statistics": {
            "total_analyses": stats["total_analyses"],
            "average_score": stats["average_score"],
            "best_score": stats["best_score"]
        },
        "history": [
            dict(row) for row in history
        ]
    })


# FILE SIZE ERROR
@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "message": "File is too large. Maximum size is 5 MB."
    }), 413


if __name__ == "__main__":
    init_db()
    app.run(debug=True, port=5000)
