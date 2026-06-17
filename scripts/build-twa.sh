#!/bin/bash
# TWA Build Script for Hoops Dynasty Manager
# This script wraps the Bubblewrap CLI commands to generate the Android app
#
# Prerequisites:
#   - Node.js 18+ and npm
#   - Java JDK 17+
#   - Android SDK (Bubblewrap will offer to install it)
#   - Your app deployed on Vercel with a working manifest.json
#
# Usage:
#   ./scripts/build-twa.sh https://your-app.vercel.app

set -euo pipefail

if [ -z "$1" ]; then
  echo "❌ Usage: $0 <YOUR_VERCEL_APP_URL>"
  echo "   Example: $0 https://hoops-dynasty.vercel.app"
  exit 1
fi

APP_URL="$1"
WORK_DIR="$HOME/hoops-dynasty-twa"

echo "🏀 Hoops Dynasty Manager — TWA Build Script"
echo "============================================"
echo "App URL: $APP_URL"
echo "Work dir: $WORK_DIR"
echo ""

# Check prerequisites
echo "📋 Checking prerequisites..."

if ! command -v npm &> /dev/null; then
  echo "❌ npm not found. Install Node.js 18+ first."
  exit 1
fi

if ! command -v java &> /dev/null; then
  echo "❌ Java not found. Install JDK 17+ first."
  echo "   Ubuntu/Debian: sudo apt install openjdk-17-jdk"
  echo "   macOS: brew install openjdk@17"
  exit 1
fi

# Install Bubblewrap CLI if needed
if ! command -v bubblewrap &> /dev/null; then
  echo "📦 Installing Bubblewrap CLI..."
  npm install -g @bubblewrap/cli
fi

echo "✅ All prerequisites OK"
echo ""

# Init project if doesn't exist
if [ ! -d "$WORK_DIR" ]; then
  echo "🔧 Initializing TWA project..."
  mkdir -p "$WORK_DIR"
  cd "$WORK_DIR"

  bubblewrap init --manifest "$APP_URL/manifest.json" <<EOF
Hoops Dynasty Manager
Hoops Dynasty
Hoops Dynasty
com.hoopsdynasty.app
standalone
portrait
#0a0a0a
#0a0a0a
#0a0a0a
#0a0a0a
#f97316
y
EOF

  echo "✅ TWA project initialized"
else
  echo "📁 TWA project already exists, updating..."
  cd "$WORK_DIR"
  bubblewrap update
fi

echo ""
echo "🔨 Building Android App Bundle (.aab)..."
echo "   This will take 5-10 minutes..."
echo ""

bubblewrap build

echo ""
echo "✅ BUILD COMPLETE!"
echo ""
echo "📦 Generated files in: $WORK_DIR"
echo "   - app-release-signed.apk (for direct testing on your phone)"
echo "   - app-release-bundle.aab (for Google Play Store upload)"
echo ""
echo "👉 Next steps:"
echo "   1. Test the APK on your Android phone: adb install app-release-signed.apk"
echo "   2. Upload the AAB to Google Play Console"
echo "   3. See DEPLOYMENT.md for full Play Store publishing instructions"
