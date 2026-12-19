# PromptShorts

**AI-powered podcast and video clipping platform.**

PromptShorts transforms long-form podcast and video content into short,
shareable clips using AI-powered transcription, natural-language
instructions, intelligent clip selection, and automated video
processing.

Instead of manually reviewing hours of footage, users can upload a
video, describe the moments they want to extract, and let the platform
identify and generate relevant clips.

------------------------------------------------------------------------

## Overview

Creating short-form content from long-form recordings is a
time-consuming process. Finding relevant moments, identifying
timestamps, extracting clips, and adapting videos for different formats
often requires substantial manual editing.

PromptShorts was built to automate this workflow through a combination
of speech recognition, large language models, video processing, and
asynchronous job execution.

### Key capabilities

-   **Video uploads:** Upload long-form video files for processing.
-   **AI-powered transcription:** Generate timestamped transcripts using
    Deepgram.
-   **Natural-language clip extraction:** Describe the content or
    moments you want to find using ordinary language.
-   **Intelligent clip selection:** Analyze transcripts and identify
    relevant segments using OpenAI models.
-   **Relevance validation:** Independently evaluate selected clips
    against the user's request and verify supporting transcript
    evidence.
-   **Automatic video cropping:** Generate dynamic portrait-oriented
    crops using MediaPipe.
-   **Asynchronous processing:** Process videos and clips through
    background job queues.
-   **Concurrent clip uploads:** Extract and upload multiple clips
    independently.
-   **Source artifact caching:** Persist source-dependent artifacts so
    repeated extraction requests can reuse existing transcription and
    crop data.
-   **Usage-based subscriptions:** Manage processing limits and
    subscription billing through Polar.

------------------------------------------------------------------------

## How It Works

The processing workflow separates source-dependent operations from
prompt-dependent operations.

1.  **Upload:** The user selects a video, which is uploaded to cloud
    storage.
2.  **Transcription:** Deepgram generates a timestamped transcript.
3.  **Source analysis:** Source-dependent processing artifacts,
    including crop timeline information, are generated and persisted.
4.  **Prompt interpretation:** The user describes the type of moments
    they want to extract.
5.  **AI selection:** OpenAI analyzes the transcript and identifies
    relevant segments.
6.  **Relevance verification:** Candidate clips are evaluated against
    the original request, with transcript evidence checked before
    acceptance.
7.  **Clip generation:** FFmpeg and the cropping pipeline generate the
    selected video segments.
8.  **Delivery:** Generated clips are uploaded to cloud storage and made
    available to the user.

### Source artifact reuse

A key architectural decision is separating reusable source artifacts
from prompt-specific extraction.

For repeated requests using the same source video, the platform can
reuse persisted transcription and source-dependent processing data
rather than performing those expensive operations again.

This allows users to explore different extraction instructions without
repeatedly processing the original source from scratch.

------------------------------------------------------------------------

## Architecture

PromptShorts uses a modular frontend/backend architecture with
asynchronous processing.

``` text
                   ┌─────────────────────┐
                   │      Frontend       │
                   │    Next.js / React  │
                   └──────────┬──────────┘
                              │
                              ▼
                   ┌─────────────────────┐
                   │      NestJS API     │
                   │  Authentication     │
                   │  Video Management   │
                   │  Subscriptions      │
                   │  Usage Management  │
                   └──────────┬──────────┘
                              │
                 ┌────────────┴────────────┐
                 ▼                         ▼
        ┌─────────────────┐       ┌─────────────────┐
        │   PostgreSQL    │       │      Redis      │
        │                 │       │                 │
        │ Prisma ORM      │       │ BullMQ Queues   │
        │ Source Metadata │       │ Job Management  │
        │ Usage Records   │       │                 │
        └─────────────────┘       └────────┬────────┘
                                           │
                                           ▼
                                 ┌──────────────────┐
                                 │ Background Worker│
                                 │                  │
                                 │ Transcription    │
                                 │ Clip Selection   │
                                 │ Video Processing │
                                 │ Clip Uploads     │
                                 └────────┬─────────┘
                                          │
                  ┌───────────────────────┼──────────────────┐
                  ▼                       ▼                  ▼
          ┌──────────────┐       ┌──────────────┐    ┌──────────────┐
          │ Cloudflare R2│       │  Deepgram    │    │   OpenAI     │
          │              │       │              │    │              │
          │ Source Videos│       │ Transcription│    │ AI Selection │
          │ Generated    │       │              │    │ Relevance    │
          │ Clips        │       │              │    │ Validation   │
          └──────────────┘       └──────────────┘    └──────────────┘

                                 MediaPipe
                                 FFmpeg
```

------------------------------------------------------------------------

## Technology Stack

  Layer                Technologies
  -------------------- -----------------------------
  Frontend             Next.js, React, TypeScript
  Backend              NestJS, Node.js, TypeScript
  Database             PostgreSQL
  ORM                  Prisma
  Background Jobs      BullMQ, Redis
  Object Storage       Cloudflare R2
  Speech Recognition   Deepgram
  AI Processing        OpenAI
  Video Processing     FFmpeg
  Dynamic Cropping     MediaPipe
  Payments             Polar
  Email                Resend
  Containerization     Docker

------------------------------------------------------------------------

## Engineering Highlights

### 1. Asynchronous video processing

Video processing is handled through background workers rather than
blocking API requests.

BullMQ manages processing jobs and enables independent execution of
video-processing and clip-upload tasks.

### 2. Source-level artifact persistence

The architecture separates reusable source data from individual
extraction requests.

Persisted source artifacts reduce redundant transcription and
source-dependent processing when users submit different prompts for the
same video.

### 3. AI clip relevance validation

Clip selection is not based solely on keyword matching.

The system evaluates semantic relevance, checks whether a candidate
genuinely satisfies the user's request, and uses transcript evidence to
reject unsupported selections.

### 4. Idempotent usage accounting

Processing usage is tracked at the source-file level within the
applicable billing period.

Repeated extraction requests using an already charged source do not
repeatedly consume the same source duration.

### 5. Concurrent clip generation

Clip extraction and uploads are designed to execute independently,
allowing generated clips to become available without waiting for every
other clip to finish.

### 6. Persistent cloud storage

Source videos and generated clips are stored in Cloudflare R2, while
PostgreSQL maintains application metadata and processing records.

------------------------------------------------------------------------

## Project Structure

``` text
prompt-shorts/
│
├── frontend/       # Next.js application
│
├── backend/        # NestJS API and background workers
│
└── README.md
```

The backend contains the application modules, Prisma database schema and
migrations, queue processors, AI integrations, and video-processing
services.

------------------------------------------------------------------------

## Getting Started

### Prerequisites

Before running the project, install:

-   Node.js 24+
-   npm
-   PostgreSQL
-   Redis
-   FFmpeg
-   Python 3
-   A Python environment capable of running the MediaPipe dependencies

You will also need credentials for the external services used by the
application.

### 1. Clone the repository

``` bash
git clone https://github.com/Kazim-developer/prompt-shorts.git
cd prompt-shorts
```

### 2. Configure environment variables

Configure the environment variables for both the frontend and backend.

The backend requires configuration for:

-   PostgreSQL database connection
-   Redis connection
-   Cloudflare R2 storage
-   OpenAI API
-   Deepgram API
-   Polar billing
-   Resend email
-   Authentication and application security
-   Video-processing and worker configuration

The frontend requires the backend API URL and its application-specific
configuration.

**Important:** Never commit API keys, credentials, secrets, or
production environment files to version control.

### 3. Install dependencies

Frontend:

``` bash
cd frontend
npm install
```

Backend:

``` bash
cd ../backend
npm install
```

### 4. Configure the database

Configure the PostgreSQL connection and run the Prisma database
migrations using the project's migration configuration.

### 5. Start the application

Run the frontend, backend API, and background worker using their
respective development scripts.

The backend provides separate API and worker processes, so both must be
running for the complete video-processing workflow.

------------------------------------------------------------------------

## External Services

PromptShorts integrates with the following services:

  Service         Purpose
  --------------- ----------------------------------------------------
  OpenAI          AI-powered clip selection and relevance evaluation
  Deepgram        Speech-to-text transcription
  Cloudflare R2   Video and clip storage
  Polar           Subscription and checkout management
  Resend          Transactional email delivery
  Redis           Background job coordination
  PostgreSQL      Persistent application data

Each service requires its own account and API credentials.

------------------------------------------------------------------------

## Development

The project uses TypeScript across the frontend and backend.

Backend type checking:

``` bash
npx tsc --noEmit
```

Backend tests:

``` bash
npx vitest run
```

Run these commands from the backend directory.

------------------------------------------------------------------------

## Security

-   Keep all API credentials in environment variables.
-   Never expose secret keys in frontend code.
-   Validate uploaded files before processing.
-   Use authenticated access for user-specific resources.
-   Restrict access to stored video assets through controlled storage
    URLs.
-   Apply appropriate authorization checks to billing and usage
    operations.

------------------------------------------------------------------------

## License

No open-source license has been specified for this repository.

Unless a license is added, all rights remain reserved by the copyright
holder. Please contact the repository owner before redistributing or
using this project commercially.

------------------------------------------------------------------------

## Author

**Muhammad Kazim Raza**

Software Engineer \| Founder

GitHub: [@Kazim-developer](https://github.com/Kazim-developer)

------------------------------------------------------------------------

*PromptShorts was built to explore how AI, speech recognition, and
automated video processing could simplify the creation of short-form
content from long-form recordings.*
