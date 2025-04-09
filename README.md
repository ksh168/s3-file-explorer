# S3 File Explorer

A desktop application to explore and manage S3 buckets and files.

## Features

- Browse S3 buckets and files
- Upload and download files
- Manage S3 file permissions
- Cross-platform (Windows, macOS, Linux)

## Development

### Prerequisites

- Node.js (>= 16.x)
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/s3-file-explorer.git
cd s3-file-explorer

# Install dependencies
npm install
```

### Running in Development Mode

```bash
# Run the Electron app in development mode
npm run electron:dev
```

This will start the development server and launch the Electron application.

## Building for Windows

You can build the application for Windows using our enhanced build script:

```bash
# Using the enhanced build script (recommended)
node build-windows.js
```

This script provides detailed progress information and better error handling.

Alternatively, you can use the standard build command:

```bash
# Build for Windows using standard commands
npm run electron:build -- --win
```

The built application will be in the `release` directory.

## Building for Other Platforms

```bash
# Build for macOS
npm run electron:build -- --mac

# Build for Linux
npm run electron:build -- --linux
```

## Packaging

To package the application without building installers:

```bash
npm run electron:package
```

## Troubleshooting

If you encounter any issues:

1. Make sure all dependencies are installed
2. Check that Node.js version is 16.x or higher
3. For Windows builds, ensure you have the necessary build tools installed

## License

MIT 