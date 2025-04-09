#!/bin/bash

# Script to build the S3 File Explorer app for Windows

echo "Building S3 File Explorer for Windows..."

# Build the web application
npm run build

# Package for Windows
npm run electron:build -- --win

echo "Build complete! The Windows installer can be found in the 'release' directory." 