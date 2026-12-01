
const API_URL = "http://127.0.0.1:5000/api";

// GET LOGGED-IN USER
const user = JSON.parse(
    sessionStorage.getItem("talentsphereUser") || "null"
);

if (!user) {
    window.location.href = "index.html";
}

// DISPLAY USER
const userName = document.getElementById("user-name");
const welcomeMessage = document.getElementById("welcome-message");

if (userName) userName.textContent = user.name;
if (welcomeMessage) {
    welcomeMessage.textContent = `Welcome back, ${user.name}!`;
}


// SAFE HTML OUTPUT
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// LOGOUT
function logout() {
    sessionStorage.removeItem("talentsphereUser");
    window.location.href = "index.html";
}


// CREATE DASHBOARD STATISTICS SECTION
function createDashboardOverview() {
    if (document.getElementById("dashboard-overview")) return;

    const section = document.createElement("section");
    section.id = "dashboard-overview";

    section.innerHTML = `
        <h2>Dashboard Overview</h2>

        <div class="ts-stats">
            <div class="ts-stat-card">
                <h3 id="total-analyses">0</h3>
                <p>Total Resume Analyses</p>
            </div>

            <div class="ts-stat-card">
                <h3 id="average-score">0</h3>
                <p>Average Resume Score</p>
            </div>

            <div class="ts-stat-card">
                <h3 id="best-score">0</h3>
                <p>Best Resume Score</p>
            </div>
        </div>

        <div class="ts-history">
            <h2>Resume Analysis History</h2>
            <div id="resume-history">
                Loading history...
            </div>
        </div>
    `;

    const style = document.createElement("style");

    style.textContent = `
        #dashboard-overview {
            margin: 25px auto;
            width: 90%;
            max-width: 1200px;
            color: inherit;
        }

        .ts-stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
            gap: 18px;
            margin: 20px 0;
        }

        .ts-stat-card {
            padding: 22px;
            border-radius: 14px;
            background: #20213a;
            color: white;
            text-align: center;
        }

        .ts-stat-card h3 {
            font-size: 30px;
            margin: 0 0 8px;
            color: #a78bfa;
        }

        .ts-stat-card p {
            margin: 0;
        }

        .ts-history {
            margin-top: 25px;
            padding: 22px;
            border-radius: 14px;
            background: #20213a;
            color: white;
        }

        .ts-history-item {
            padding: 15px 5px;
            border-bottom: 1px solid #45455f;
        }

        .ts-history-item:last-child {
            border-bottom: none;
        }

        .ts-history-item p {
            margin: 6px 0;
        }

        .ts-score {
            color: #a78bfa;
            font-weight: bold;
        }

        @media(max-width: 600px) {
            #dashboard-overview {
                width: 95%;
            }
        }
    `;

    document.head.appendChild(style);

    const main = document.querySelector("main");
    const dashboardContainer =
        document.querySelector(".dashboard-container");

    if (main) {
        main.prepend(section);
    } else if (dashboardContainer) {
        dashboardContainer.prepend(section);
    } else {
        const navbar = document.querySelector("nav");
        if (navbar) {
            navbar.insertAdjacentElement("afterend", section);
        } else {
            document.body.prepend(section);
        }
    }
}


// LOAD DASHBOARD STATISTICS AND HISTORY
async function loadDashboard() {
    createDashboardOverview();

    try {
        const response = await fetch(
            `${API_URL}/dashboard/${user.id}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load dashboard.");
        }

        document.getElementById("total-analyses").textContent =
            data.statistics.total_analyses;

        document.getElementById("average-score").textContent =
            data.statistics.average_score + "/100";

        document.getElementById("best-score").textContent =
            data.statistics.best_score + "/100";

        const historyContainer =
            document.getElementById("resume-history");

        if (!data.history.length) {
            historyContainer.innerHTML =
                "<p>No resume analyses yet. Upload your first resume!</p>";
            return;
        }

        historyContainer.innerHTML = data.history.map(item => `
            <div class="ts-history-item">
                <strong>${escapeHTML(item.filename)}</strong>
                <p class="ts-score">
                    Resume Score: ${escapeHTML(item.score)}/100
                </p>
                <p>Words: ${escapeHTML(item.word_count)}</p>
                <p>Date: ${escapeHTML(item.created_at)}</p>
            </div>
        `).join("");

    } catch (error) {
        document.getElementById("resume-history").textContent =
            error.message;
    }
}


// RESUME ANALYSIS
async function uploadResume() {
    const fileInput = document.getElementById("resume-file");
    const resultArea = document.getElementById("upload-message");

    if (!fileInput || !fileInput.files.length) {
        alert("Please select a PDF or DOCX resume.");
        return;
    }

    const file = fileInput.files[0];

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("user_id", user.id);

    resultArea.innerHTML = "Analyzing your resume...";

    try {
        const response = await fetch(
            `${API_URL}/analyze-resume`,
            {
                method: "POST",
                body: formData
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Resume analysis failed.");
        }

        resultArea.innerHTML = `
            <div class="analysis-result">
                <h3>Resume Analysis Completed!</h3>

                <h2>Resume Score: ${escapeHTML(data.score)}/100</h2>

                <p>Word Count: ${escapeHTML(data.word_count)}</p>

                <h4>Skills Found</h4>
                <p>
                    ${data.skills.length
                        ? data.skills.map(escapeHTML).join(", ")
                        : "No skills detected."}
                </p>

                <h4>Sections Found</h4>
                <p>
                    ${data.sections.length
                        ? data.sections.map(escapeHTML).join(", ")
                        : "No sections detected."}
                </p>

                <h4>Missing Sections</h4>
                <p>
                    ${data.missing_sections.length
                        ? data.missing_sections.map(escapeHTML).join(", ")
                        : "All important sections detected."}
                </p>

                <h4>Suggestions for Improvement</h4>
                <ul>
                    ${data.suggestions.map(item =>
                        `<li>${escapeHTML(item)}</li>`
                    ).join("")}
                </ul>
            </div>
        `;

        // Refresh saved history and statistics
        await loadDashboard();

    } catch (error) {
        resultArea.textContent = error.message;
    }
}


// SKILL ASSESSMENT QUESTIONS
const questions = [
    {
        question: "Which language is commonly used for data analysis?",
        options: ["HTML", "Python", "CSS", "XML"],
        answer: "Python"
    },
    {
        question: "Which data structure stores key-value pairs?",
        options: ["List", "Tuple", "Dictionary", "String"],
        answer: "Dictionary"
    },
    {
        question: "What does SQL stand for?",
        options: [
            "Structured Query Language",
            "Simple Question Language",
            "System Query Logic",
            "Standard Quick Language"
        ],
        answer: "Structured Query Language"
    },
    {
        question: "Which library is used for numerical computing in Python?",
        options: ["NumPy", "Flask", "Django", "React"],
        answer: "NumPy"
    },
    {
        question: "What does HTML stand for?",
        options: [
            "Hyper Text Markup Language",
            "High Transfer Machine Language",
            "Hyper Tool Multi Language",
            "Home Text Markup Language"
        ],
        answer: "Hyper Text Markup Language"
    },
    {
        question: "Which algorithm is used for classification?",
        options: [
            "Linear Regression",
            "Decision Tree",
            "Apriori",
            "K-Means only"
        ],
        answer: "Decision Tree"
    },
    {
        question: "Which command displays the current Git status?",
        options: [
            "git start",
            "git status",
            "git showall",
            "git check"
        ],
        answer: "git status"
    },
    {
        question: "Which SQL command retrieves data?",
        options: ["INSERT", "UPDATE", "SELECT", "DELETE"],
        answer: "SELECT"
    },
    {
        question: "What is machine learning?",
        options: [
            "A type of database",
            "A way for computers to learn patterns from data",
            "A programming language",
            "A web browser"
        ],
        answer: "A way for computers to learn patterns from data"
    },
    {
        question: "Which tool is commonly used for version control?",
        options: ["Git", "Excel", "PowerPoint", "Photoshop"],
        answer: "Git"
    }
];


// DISPLAY SKILL QUIZ
function showSkills() {
    const section = document.getElementById("skills-section");

    if (!section) return;

    section.style.display = "block";

    const quizForm = document.getElementById("quiz-form");

    if (!quizForm) return;

    quizForm.innerHTML = questions.map((question, index) => `
        <div class="quiz-question">
            <h4>${index + 1}. ${escapeHTML(question.question)}</h4>

            ${question.options.map(option => `
                <label style="display:block; margin:8px 0;">
                    <input
                        type="radio"
                        name="question-${index}"
                        value="${escapeHTML(option)}"
                    >
                    ${escapeHTML(option)}
                </label>
            `).join("")}
        </div>
    `).join("") + `
        <button type="button" onclick="submitQuiz()">
            Submit Assessment
        </button>
    `;

    const result = document.getElementById("quiz-result");
    if (result) result.innerHTML = "";
}


// SUBMIT QUIZ
function submitQuiz() {
    let score = 0;
    let answered = 0;

    questions.forEach((question, index) => {
        const selected = document.querySelector(
            `input[name="question-${index}"]:checked`
        );

        if (selected) {
            answered++;

            if (selected.value === question.answer) {
                score++;
            }
        }
    });

    if (answered !== questions.length) {
        alert("Please answer all 10 questions.");
        return;
    }

    const percentage = Math.round(
        (score / questions.length) * 100
    );

    const result = document.getElementById("quiz-result");

    if (result) {
        result.innerHTML = `
            <h3>Assessment Completed!</h3>
            <h2>Your Score: ${score}/${questions.length}</h2>
            <h3>${percentage}%</h3>
            <p>
                ${percentage >= 80
                    ? "Excellent work! You have strong fundamentals."
                    : percentage >= 50
                        ? "Good effort! Keep practicing to improve."
                        : "Keep learning and practice regularly."}
            </p>
        `;
    }
}


// CAREER RECOMMENDATION DATA
const careers = [
    {
        name: "Python Developer",
        skills: ["python", "sql", "git", "flask"],
        description: "Develop applications and backend systems using Python."
    },
    {
        name: "Data Analyst",
        skills: ["python", "sql", "excel", "power bi", "data analysis"],
        description: "Analyze data and create meaningful business insights."
    },
    {
        name: "Machine Learning Engineer",
        skills: ["python", "machine learning", "numpy", "pandas"],
        description: "Build and improve machine learning models."
    },
    {
        name: "Frontend Developer",
        skills: ["html", "css", "javascript", "react"],
        description: "Create interactive and responsive websites."
    },
    {
        name: "Full Stack Developer",
        skills: ["html", "css", "javascript", "python", "sql", "react"],
        description: "Build both frontend and backend web applications."
    },
    {
        name: "Database Developer",
        skills: ["sql", "mysql", "python", "mongodb"],
        description: "Design, manage and maintain databases."
    }
];


// DISPLAY CAREER SECTION
function showCareers() {
    const section = document.getElementById("careers-section");

    if (section) {
        section.style.display = "block";
        section.scrollIntoView({ behavior: "smooth" });
    }
}


// RECOMMEND CAREERS
function recommendCareers() {
    const result = document.getElementById("career-result");

    if (!result) return;

    const selectedSkills = [
        ...document.querySelectorAll(
            '#careers-section input[type="checkbox"]:checked'
        )
    ].map(input => input.value.toLowerCase().trim());

    if (!selectedSkills.length) {
        result.innerHTML = "<p>Please select at least one skill.</p>";
        return;
    }

    const recommendations = careers.map(career => {
        const matched = career.skills.filter(skill =>
            selectedSkills.includes(skill)
        );

        return {
            ...career,
            matched: matched.length
        };
    })
    .filter(career => career.matched > 0)
    .sort((a, b) => b.matched - a.matched);

    if (!recommendations.length) {
        result.innerHTML =
            "<p>No matching careers found. Try selecting more skills.</p>";
        return;
    }

    result.innerHTML = `
        <h3>Recommended Careers for You</h3>

        ${recommendations.map(career => `
            <div class="career-card">
                <h4>${escapeHTML(career.name)}</h4>
                <p>${escapeHTML(career.description)}</p>
                <p>
                    Matching Skills:
                    ${career.matched}/${career.skills.length}
                </p>
            </div>
        `).join("")}
    `;
}


// MAKE FUNCTIONS AVAILABLE TO HTML BUTTONS
window.logout = logout;
window.uploadResume = uploadResume;
window.showSkills = showSkills;
window.submitQuiz = submitQuiz;
window.showCareers = showCareers;
window.recommendCareers = recommendCareers;


// INITIALIZE DASHBOARD
document.addEventListener("DOMContentLoaded", () => {
    loadDashboard();
});
