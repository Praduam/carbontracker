# EcoPulse | Carbon Footprint Tracker & Action Planner

EcoPulse is a premium, glassmorphic dark-theme web application designed to help individuals track, understand, and reduce their carbon footprint through responsive calculators, interactive SVG analytics, and accepted challenge tracking.

---

## 🚀 Features

- **Dashboard**: Track Net Footprint, Offset Savings, and Active challenges. Contains dynamic SVG Donut chart and a list of logged historical inputs.
- **Wizard Calculator**: Custom responsive inputs (sliders, options) with live calculations that update in real-time.
- **Interactive Action Plan**: Accept and complete challenges (e.g. Vegetarian Week, Sun Dry Clothes) which subtract emissions directly from your dashboard tracker score.
- **Analytics & Projections**: Compare your carbon footprint against the 1.5°C IPCC limit and average standards, including custom tree-planting equivalence ratings.

---

## 🛠️ Local Development

### Prerequisites

- [Node.js](https://nodejs.org/) (v18.0.0 or higher)
- Optional: [Docker](https://www.docker.com/) for local container testing

### Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the Express server:
   ```bash
   npm start
   ```
3. Open your browser and navigate to:
   ```
   http://localhost:8080
   ```

### Running with Docker Locally

To replicate the GCP Cloud Run container environment locally:

1. Build the Docker image:
   ```bash
   docker build -t ecopulse .
   ```
2. Spin up the container on port 8080:
   ```bash
   docker run -p 8080:8080 ecopulse
   ```
3. Visit `http://localhost:8080` in your web browser.

---

## ☁️ Deploying to Google Cloud Platform (GCP)

The project is configured for **Google Cloud Run**, a serverless, highly-scalable, and low-cost container platform.

### Prerequisites

1. Install the [Google Cloud SDK (gcloud CLI)](https://cloud.google.com/sdk/docs/install).
2. Create a Google Cloud Project with Billing enabled.

### Option A: Automated Script (Bash / Git Bash on Windows)

If you are using Git Bash or a similar terminal, run:
```bash
chmod +x deploy.sh
./deploy.sh
```
This script handles authentication, configures your project, submits the container build to **Google Cloud Build**, and deploys the container to **Google Cloud Run**.

### Option B: Manual Windows PowerShell / Command Line Setup

If you prefer to run the steps manually in PowerShell or Cmd:

1. **Authenticate with GCP**:
   ```powershell
   gcloud auth login
   ```

2. **Configure your Project ID**:
   ```powershell
   gcloud config set project YOUR_PROJECT_ID
   ```

3. **Enable Cloud Build & Cloud Run APIs** (only needed once per project):
   ```powershell
   gcloud services enable run.googleapis.com cloudbuild.googleapis.com
   ```

4. **Submit Container to Cloud Build**:
   ```powershell
   gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/ecopulse .
   ```

5. **Deploy to Cloud Run**:
   ```powershell
   gcloud run deploy ecopulse `
       --image gcr.io/YOUR_PROJECT_ID/ecopulse `
       --platform managed `
       --region us-central1 `
       --allow-unauthenticated
   ```
   *(Note: For Command Prompt, remove the backtick `` ` `` and run the command on a single line)*

6. **Access App**: Once the deployment finishes, the terminal will output a secure URL (e.g. `https://ecopulse-xxxxx.a.run.app`). Use this to access the live site.
