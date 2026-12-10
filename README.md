# AI Interview Preparation Platform (MERN Stack)

A state-of-the-art full-stack **AI Interview Preparation Platform** built with **MongoDB, Express, React, and Node.js**, powered by **OpenAI API (`gpt-4o-mini`, `gpt-4o`)** for personalized question generation, rubric answer grading, and improvement planning, **OpenAI Whisper STT** for speech-to-text transcription, and **LiveKit WebRTC** for live video interview calls.

---

## 🎯 Key Features

1. **JWT Authentication & Protected Routes**: Full user registration, login, token persistence, and route authorization using `bcryptjs` and `jsonwebtoken`.
2. **Resume Parsing & Extraction**: Accept PDF (`pdf-parse`) and DOCX (`mammoth`) files, extract raw text, and invoke OpenAI LLM to output structured candidate profile JSON (skills, experience, projects, target role).
3. **Customized Question Generation**: Generate 5–8 personalized technical, behavioral, or HR questions based on the candidate's parsed resume, target role, and difficulty level.
4. **Voice & Text Answer Recording**: Capture audio using browser `MediaRecorder` API, upload to backend, transcribe via OpenAI Whisper STT, and present a transcript confirmation/editing step before submitting.
5. **Structured AI Answer Evaluation**: Grade candidate answers on a strict 1–10 rubric with category scores, key strengths, missing points/weaknesses, and actionable coaching suggestions.
6. **AI Improvement Plan Synthesis**: Aggregate all session Q&As and generate 3–5 focus areas with observations and specific practice recommendations.
7. **Analytics Dashboard with Recharts**: Visualize historical score trendlines (LineChart), category domain skill proficiency (RadarChart), and weakest topic frequencies computed via **MongoDB Aggregation Pipelines**.
8. **Live Interactive Video Mock Interviews**: Live video rooms powered by LiveKit WebRTC, realistic AI interviewer voice responses powered by OpenAI TTS (`tts-1`), real-time mic visualizer, and "I'm Done Speaking" turn taking.

---

## 🏗️ Project Architecture & Folder Structure

```
AI Interview Preparation Platform/
├── server/
│   ├── config/
│   │   ├── db.js                 # MongoDB connection & fallback handling
│   │   └── openai.js             # OpenAI API configuration
│   ├── models/
│   │   ├── User.js               # User schema
│   │   ├── Resume.js             # Resume & extracted JSON schema
│   │   ├── Session.js            # Interview session metadata
│   │   ├── Question.js           # Generated questions schema
│   │   ├── Answer.js             # Submitted user answers & audio URLs
│   │   ├── Feedback.js           # 1-10 grade, strengths, weaknesses
│   │   ├── ImprovementPlan.js    # AI focus areas & recommendations
│   │   └── AnalyticsSnapshot.js  # Precomputed or cached metrics
│   ├── prompts/
│   │   ├── resumePrompts.js      # Prompts for resume data extraction
│   │   ├── questionPrompts.js    # Prompts for question generation
│   │   ├── feedbackPrompts.js    # Prompts for answer grading rubric
│   │   └── improvementPrompts.js # Prompts for session improvement plan
│   ├── services/
│   │   ├── llmService.js         # OpenAI LLM service abstraction (gpt-4o-mini, gpt-4o)
│   │   ├── sttService.js         # OpenAI Whisper STT transcription service
│   │   ├── ttsService.js         # OpenAI TTS audio generator (tts-1)
│   │   ├── livekitService.js     # LiveKit token & room service
│   │   └── resumeParser.js       # pdf-parse & mammoth document parsing
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT auth middleware
│   │   └── uploadMiddleware.js   # Multer file upload handlers
│   ├── controllers/
│   └── routes/
└── client/
    ├── src/
    │   ├── components/           # Navbar, PreCallPermissionsModal, AnswerRecorder, etc.
    │   ├── context/              # AuthContext & SessionContext
    │   ├── pages/                # LandingPage, Dashboard, LiveInterviewSession, etc.
    │   └── services/             # Axios API client
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## 🔑 Environment Variables Setup

Create a `.env` file inside the `server/` directory:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/ai-interview-prep
JWT_SECRET=super-secret-ai-interview-prep-jwt-key-2026
OPENAI_API_KEY=your_openai_api_key_here
LIVEKIT_API_KEY=your_livekit_api_key
LIVEKIT_API_SECRET=your_livekit_secret
LIVEKIT_URL=wss://your-livekit-server-url
```

> **Note**: The system includes a realistic service mock layer if `OPENAI_API_KEY` is not provided or MongoDB is offline during initial sandbox evaluation.

---

## 💻 Local Installation & Setup

### 1. Backend Setup
```bash
cd server
npm install
npm run dev
# Server will start on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd client
npm install
npm run dev
# Client will start on http://localhost:3000
```

---

## 📡 REST API Summary

- **`POST /api/auth/register`**: Create new account
- **`POST /api/auth/login`**: Authenticate user and return JWT
- **`GET /api/auth/me`**: Fetch current user
- **`POST /api/resumes/upload`**: Upload PDF/DOCX resume & extract structured JSON
- **`GET /api/resumes`**: List user resumes
- **`POST /api/sessions/start`**: Configure role, difficulty, interview type, & generate questions
- **`GET /api/sessions/:id`**: Fetch session details, questions, answers, and feedback
- **`POST /api/answers/transcribe`**: Upload audio & transcribe via OpenAI Whisper STT
- **`POST /api/answers/submit`**: Submit answer text/audio for 1-10 rubric grading
- **`POST /api/sessions/:id/complete`**: Complete session & generate AI Improvement Plan
- **`POST /api/sessions/:id/live/token`**: Generate LiveKit WebRTC room token
- **`POST /api/sessions/:id/live/tts`**: Generate OpenAI spoken voice audio for live interview
- **`GET /api/analytics/dashboard`**: Run MongoDB aggregation pipelines for charts

## Admin access and sign-in

The Admin navigation item opens the question bank at `/admin`. An owner can grant access by setting an existing, confirmed user's `role` field to `admin` in MongoDB. Accounts previously granted access through `ADMIN_EMAIL` need this role. New accounts start with the `user` role.

New login and signup sessions expire 30 minutes after authentication. Refreshing a session retains its original deadline. Tokens issued by earlier versions retain their existing expiration.

Both authentication forms check address syntax and reject the domain typos `gmali.com` and `yahho.com`. Signup accepts established email providers and checks DNS mail routing for other domains. An unavailable DNS resolver returns a retry message. Inbox ownership requires a separate email confirmation flow.
