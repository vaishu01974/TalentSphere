# TalentSphere – AI-Powered Career Development Platform

TalentSphere is a web-based career development platform designed to help job seekers analyze their resumes, assess their skills, and explore suitable career opportunities.

## Features

- **User Authentication:** User registration and login.
- **Resume Analysis:** Upload PDF or DOCX resumes and receive feedback.
- **Skill Assessment:** Test your technical knowledge through MCQ quizzes.
- **Career Recommendations:** Explore career paths based on your skills.
- **Dashboard:** Track resume analysis scores and history.

## Tech Stack

**Frontend**
- HTML
- CSS
- JavaScript

**Backend**
- Python
- Flask
- SQLite

**Libraries**
- PyPDF2
- python-docx

## Project Structure

```text
TalentSphere/
├── backend/
│   ├── app.py
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   ├── dashboard.html
│   └── dashboard.js
├── uploads/
├── .gitignore
└── README.md
```

## How to Run

1. Clone the repository:
   ```bash
   git clone https://github.com/vaishu01974/TalentSphere.git
   ```

2. Install dependencies:
   ```bash
   cd TalentSphere/backend
   pip install -r requirements.txt
   ```

3. Start the Flask backend:
   ```bash
   python app.py
   ```

4. Open `frontend/index.html` using VS Code Live Server.

## Future Improvements

- AI-powered resume analysis.
- Advanced career recommendations.
- More skill assessment categories.
- Improved user experience and security.

## Author

**Vaishnavi Vitthal Mohite**
