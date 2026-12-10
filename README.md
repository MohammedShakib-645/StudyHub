# StudyHub

> A personal learning workspace for organizing lectures, subjects, notes, books, revision, and study progress — built with React, TypeScript, and Vite.

StudyHub brings your academic resources into one place. It combines a YouTube-style learning feed with subject and unit organization, a lecture player, a digital board, notes, planning tools, and local-first storage.

---

## Contents

- [Overview](#overview)
- [Features](#features)
- [How StudyHub Works](#how-studyhub-works)
- [Application Architecture](#application-architecture)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Environment and Integrations](#environment-and-integrations)
- [Data and Storage](#data-and-storage)
- [Build and Deployment](#build-and-deployment)
- [Project Structure](#project-structure)
- [Limitations and Notes](#limitations-and-notes)

---

## Overview

StudyHub is designed around a simple learning flow:

1. Discover a lecture, playlist, book, or other resource.
2. Save it to the relevant subject and unit.
3. Study in the Watch Studio or use the supporting study tools.
4. Record notes, bookmarks, and completion.
5. Review progress through the planner and analytics pages.

The application uses a modular React page structure and a shared study context to connect learning resources and progress across the workspace.

## Features

### 1. Learning dashboard and discovery

- YouTube-style home feed with subject/category filters.
- Video and playlist discovery with thumbnails and channel information.
- Search suggestions and resource search.
- Load-more browsing where supported.
- Saved resources can be opened from the dashboard and library.

### 2. Watch Studio

- Embedded YouTube player using the official YouTube IFrame Player API.
- Playlist queue and previous/next navigation.
- Theatre and fullscreen viewing modes.
- Up Next recommendations where available.
- Lecture notes, bookmarks, and completion tracking.
- Watch history and saved-lecture access.
- Manual lecture URL addition.

### 3. Subjects and syllabus organization

- Organize learning material by subject, unit, and topic.
- Preloaded subjects include:
  - Machine Learning (ML)
  - Computer Networks (CN)
  - Analysis and Design of Algorithms (ADA)
  - Operating Systems (OS)
- Add, edit, and remove subjects, units, and topics through the application.
- Track topic completion.

### 4. Channels and resource library

- Browse and follow learning channels.
- Explore channel videos and save useful resources.
- Search and filter the saved YouTube library.
- Add resources through supported URLs.
- Keep books and other reference material organized in the Books section.

### 5. Notes and bookmarks

- Create and search study notes.
- Associate notes with subjects and units.
- Save lecture bookmarks for quick access.
- Return to a saved lecture from its bookmark.

### 6. Digital Smart Board

- Multi-page digital board workspace.
- Drawing tools including pen, pencil, marker, highlighter, chalk, and eraser.
- Shapes, lines, arrows, text, and sticky notes.
- Selection, lasso, and pan tools.
- Multiple board backgrounds, including grid, graph, ruled, Cornell-style, and coordinate backgrounds.
- Board content supports page and element organization.

### 7. Planner and learning analytics

- Set daily and weekly study goals.
- Track tasks and learning activity.
- View progress by subject and unit.
- Review completion, streaks, and recent watch activity.

### 8. Additional study workspace

The application also includes dedicated sections for:

- Watch Later and Watch History.
- Downloads and Documents.
- AI Study tools, including PDF chat, quiz generation, flashcards, and summarization interfaces.
- Pomodoro focus sessions.
- Revision and exam planning.
- Courses and achievements.
- Storage management and Recycle Bin.
- Global command search (Ctrl + K / ⌘ + K).

Availability of individual tools can depend on their configuration and supported input sources.

---

## How StudyHub Works

The following diagram shows the main learning workflow:

```mermaid
flowchart TD
    A[Open StudyHub] --> B[Explore or Search Resources]
    B --> C{Choose a Resource}
    C -->|Lecture or Playlist| D[Watch Studio]
    C -->|Book or Document| E[Books / Documents]
    C -->|Personal Material| F[Smart Board / Notes]
    D --> G[Save to Subject and Unit]
    E --> G
    F --> H[Save Study Material]
    G --> I[Study and Update Progress]
    H --> I
    I --> J[Planner and Analytics]
    J --> K[Review and Revise]
    K --> B
```

## Application Architecture

StudyHub uses a page-based React frontend with shared application state and supporting serverless functions.

```mermaid
flowchart TB
    U[User] --> UI[React Application]
    UI --> L[Layout and Navigation]
    L --> P[Feature Pages]
    P --> C[StudyHub Context]
    C --> IDB[(IndexedDB)]
    P --> YT[YouTube Discovery Function]
    P --> FB[Firebase Services]
    P --> FS[Browser File and Storage APIs]
    YT --> Y[YouTube Web Content]
```

**Architecture overview**

- **React pages:** Separate screens for dashboard, subjects, Watch Studio, Smart Board, notes, planner, analytics, and other study tools.
- **Shared context:** Coordinates workspace data and actions across pages.
- **IndexedDB:** Persists supported local workspace data in the browser.
- **Netlify Functions:** Provides server-side endpoints such as the YouTube content discovery helper.
- **Firebase:** Dependencies and server-side administration support are included for configured Firebase features.
- **Browser storage APIs:** Used by supported local document and storage workflows.

---

## Tech Stack

| Area | Technology |
|---|---|
| Frontend | React 19 |
| Language | TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS |
| Icons | Lucide React |
| Motion | Motion |
| Local database | IndexedDB with idb |
| Backend functions | Netlify Functions |
| Cloud services | Firebase / Firebase Admin |
| Video playback | YouTube IFrame Player API |

---

## Getting Started

### Prerequisites

- Node.js (use a current version supported by your installed Vite release).
- npm, pnpm, or another compatible package manager.
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/MohammedShakib-645/StudyHub.git
cd StudyHub
```

### 2. Install dependencies

Using npm:

```bash
npm install
```

### 3. Start the development server

```bash
npm run dev
```

Vite will print the local development URL in the terminal. Open that address in your browser.

### 4. Create a production build

```bash
npm run build
```

### 5. Preview the production build

```bash
npm run preview
```

The build script runs the TypeScript project build before creating the Vite production bundle.

---

## Environment and Integrations

### YouTube

StudyHub uses the official YouTube IFrame Player API for embedded playback. The repository also includes a Netlify Function that extracts publicly available video, playlist, and channel information from YouTube page responses for discovery features.

YouTube page parsing is not an official YouTube Data API and may stop working if YouTube changes its page structure. If you configure a YouTube Data API key for supported API-based features, keep it in the appropriate environment configuration and never commit private credentials.

StudyHub does not provide a way to bypass YouTube access controls or platform restrictions. Use YouTube's official options for viewing and offline access where available.

### Firebase

Firebase and Firebase Admin dependencies are present in the project. Configure the Firebase client and any server-side Firebase settings using the variable names expected by the source files and your deployment environment.

**Security reminders:**

- Never put Firebase Admin service-account credentials in frontend code.
- Do not commit private keys, service-account JSON files, or production secrets.
- Apply Firestore Security Rules on the server side; hiding a page in the frontend is not a security boundary.
- Configure owner/admin access through trusted server-side verification.

If an integration is not configured, the related functionality may not work until its credentials and service settings are supplied.

---

## Data and Storage

StudyHub is designed with local-first workflows:

- Supported workspace data is persisted in browser IndexedDB.
- The application includes JSON workspace backup and restore workflows.
- Backup import supports merge or restore-style workflows.
- Browser storage is tied to the browser profile and device; it does not automatically synchronize between devices.
- Clearing browser site data can remove locally stored information. Export a backup before clearing storage or changing browsers.

Some features may use external services or server-side functions and therefore require an internet connection.

---

## Build and Deployment

### Netlify

The repository includes Netlify configuration and serverless functions. To deploy:

1. Push the repository to GitHub.
2. Import the repository into Netlify.
3. Confirm the build command is `npm run build`.
4. Set the publish directory to `dist`.
5. Add the required environment variables for the integrations you have enabled.
6. Deploy and review the function logs if a server-side feature fails.

Use the Netlify dashboard to manage deployment secrets. Do not store secrets in source control.

For local testing of Netlify Functions, use the Netlify CLI and the project's Netlify configuration.

---

## Project Structure

The repository is organized around feature pages, shared components, application context, and serverless functions. The main areas include:

```text
StudyHub/
├── netlify/
│   └── functions/
│       ├── youtube.mjs
│       └── admin.mjs
├── src/
│   ├── components/
│   │   ├── layout/
│   │   └── smartboard/
│   ├── context/
│   │   └── StudyHubContext.tsx
│   ├── pages/
│   │   ├── OverviewPage.tsx
│   │   ├── SubjectsPage.tsx
│   │   ├── LearningStudioPage.tsx
│   │   ├── SmartBoardPage.tsx
│   │   ├── NotesPage.tsx
│   │   ├── PlannerPage.tsx
│   │   └── AnalyticsPage.tsx
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── netlify.toml
├── package.json
├── tsconfig.json
└── vite.config.ts
```

This is a high-level map of the main application areas, not an exhaustive listing of every component.

---

## Limitations and Notes

- YouTube discovery based on page parsing can be affected by changes to YouTube.
- Embedded playback and offline availability are governed by YouTube and the content provider.
- Local browser data is not automatically cloud-synchronized.
- Firebase and other integrations require valid project configuration.
- A successful production build does not by itself verify every external integration or every feature end-to-end.

---

## Contributing

Suggestions, bug reports, and improvements are welcome. Before submitting a change:

1. Keep existing features working.
2. Follow the existing TypeScript and React patterns.
3. Avoid committing credentials or private user data.
4. Run the production build:

```bash
npm run build
```

---

## Author

**Mohammed Shakib**

- GitHub: [@MohammedShakib-645](https://github.com/MohammedShakib-645)

---

<p align="center">
  Built to make learning more organized, focused, and accessible.
</p>
