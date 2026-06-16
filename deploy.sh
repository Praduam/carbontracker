#!/bin/bash

# EcoPulse GCP Deployment Helper Script
# This script automates building with Cloud Build and deploying to Cloud Run.

set -e

echo "===================================================="
echo "    EcoPulse GCP Cloud Run Deployment Automation    "
echo "===================================================="

# Check if gcloud CLI is installed
if ! command -v gcloud &> /dev/null
then
    echo "ERROR: gcloud CLI could not be found."
    echo "Please download and install Google Cloud SDK: https://cloud.google.com/sdk"
    exit 1
fi

# Ensure user is authenticated
echo "Checking authentication status..."
gcloud auth list --filter=status=ACTIVE --format="value(account)" | grep -q "@" || {
    echo "You are not authenticated. Starting 'gcloud auth login'..."
    gcloud auth login
}

# Prompt for Project ID
CURRENT_PROJECT=$(gcloud config get-value project 2>/dev/null)
read -p "Enter your Google Cloud Project ID [current: $CURRENT_PROJECT]: " PROJECT_ID
PROJECT_ID=${PROJECT_ID:-$CURRENT_PROJECT}

if [ -z "$PROJECT_ID" ]; then
    echo "ERROR: Project ID cannot be empty."
    exit 1
fi

# Configure gcloud Project
echo "Configuring project: $PROJECT_ID..."
gcloud config set project "$PROJECT_ID"

# Enable Cloud Run and Cloud Build APIs
echo "Enabling Google Cloud APIs (Cloud Run & Cloud Build)..."
gcloud services enable run.googleapis.com cloudbuild.googleapis.com

# Define Service Details
SERVICE_NAME="ecopulse"
REGION="us-central1"
IMAGE_TAG="gcr.io/$PROJECT_ID/$SERVICE_NAME"

# Build the Container using Cloud Build (Serverless Build)
echo "Submitting docker build to Google Cloud Build..."
gcloud builds submit --tag "$IMAGE_TAG" .

# Deploy container image to Google Cloud Run
echo "Deploying container to Google Cloud Run..."
gcloud run deploy "$SERVICE_NAME" \
    --image "$IMAGE_TAG" \
    --platform managed \
    --region "$REGION" \
    --allow-unauthenticated

# Retrieve deployment URL
DEPLOY_URL=$(gcloud run services describe "$SERVICE_NAME" --platform managed --region "$REGION" --format="value(status.url)")

echo "===================================================="
echo " SUCCESS: EcoPulse is live!"
echo " App URL: $DEPLOY_URL"
echo "===================================================="
