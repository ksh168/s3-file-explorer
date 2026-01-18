# S3 File Explorer

A modern web-based file browser for S3-compatible object storage services. Manage files across multiple S3 buckets from AWS, Wasabi, DigitalOcean Spaces, Backblaze B2, MinIO, and other S3-compatible providers—all from a single, intuitive interface.

## Features

- **Multi-Provider Support**: Connect to AWS S3, Wasabi, DigitalOcean Spaces, Backblaze B2, MinIO, or any S3-compatible service
- **File Management**: Browse, upload, download, delete, and copy files with an intuitive UI
- **Secure Authentication**: User authentication with password hashing and session management
- **Modern UI**: Built with React, TypeScript, and Tailwind CSS using shadcn/ui components
- **File Preview**: Preview images and videos directly in the browser
- **PDF Viewer**: Built-in PDF viewing capability
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Multi-Bucket Support**: Add, manage, and switch between multiple bucket configurations
- **Full-Text Search**: Easily search for files in your buckets
- **Breadcrumb Navigation**: Easy navigation through folder hierarchies

## Tech Stack

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **shadcn/ui** - Component library
- **TanStack React Query** - Server state management
- **React Hook Form** - Form management
- **Zod** - Schema validation

### Backend
- **Express.js** - Web server
- **TypeScript** - Type safety
- **Drizzle ORM** - Database ORM
- **Passport.js** - Authentication
- **AWS SDK v3** - S3 client
- **SQLite** - Lightweight database (via better-sqlite3)

### DevOps
- **Docker** - Containerization
- **Node.js 20** - Runtime

## Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd S3FileExplorer
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env` file in the root directory:
   ```env
   # Database (optional, defaults to s3manager.db)
   DB_PATH=/path/to/s3manager.db
   
   # Session
   SESSION_SECRET=your-secret-key
   
   # Node environment
   NODE_ENV=development
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

   The application will be available at `http://localhost:5173`

## Usage

### First Time Setup

1. The application will create a default admin user on first launch
2. Log in with the default credentials
3. Change your password immediately
4. Add your S3 bucket configurations

### Adding a Bucket

1. Click "Add Bucket" in the bucket list
2. Enter your bucket details:
   - **Name**: Display name for the bucket
   - **Provider**: Select your S3 provider (AWS, Wasabi, etc.)
   - **Region**: S3 region (for AWS) or server region
   - **Access Key**: Your S3 access key
   - **Secret Key**: Your S3 secret key
   - **Endpoint**: Custom endpoint (required for non-AWS providers)
3. Click "Add" to save the configuration

### Managing Files

- **Browse**: Click on folders to navigate
- **Upload**: Drag and drop files or use the upload button
- **Download**: Click the download icon next to a file
- **Delete**: Click the delete icon (with confirmation)
- **Copy**: Copy file paths to clipboard
- **Preview**: Click on image/video files to preview

## Building for Production

### Build the application
```bash
npm run build
```

This creates optimized builds for both client and server in the `dist/` directory.

### Run in production
```bash
npm start
```

## Docker Deployment

### Build the Docker image
```bash
docker build -t s3-file-explorer:latest .
```

### Run the container
```bash
docker run -p 3000:5000 \
  -v s3explorer-data:/app/data \
  -e SESSION_SECRET="your-secret-key" \
  s3-file-explorer:latest
```

## Project Structure

```
├── client/               # React frontend
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── hooks/        # Custom React hooks
│   │   ├── lib/          # Utility functions
│   │   └── store/        # State management
│   └── index.html
├── server/               # Express backend
│   ├── auth/             # Authentication logic
│   ├── routes/           # API routes
│   ├── s3-client.ts      # S3 client wrapper
│   └── index.ts          # Server entry point
├── shared/               # Shared types and schemas
│   └── schema.ts         # Zod schemas and types
└── Dockerfile            # Docker configuration
```

## API Endpoints

### Authentication
- `POST /auth/register` - Register a new user
- `POST /auth/login` - Login with credentials
- `POST /auth/logout` - Logout current user
- `POST /auth/change-password` - Change password

### Buckets
- `GET /api/buckets` - List all buckets
- `POST /api/buckets` - Create a new bucket
- `PUT /api/buckets/:id` - Update bucket configuration
- `DELETE /api/buckets/:id` - Delete bucket configuration

### Files
- `GET /api/files/:bucketId` - List files in a bucket
- `POST /api/files/:bucketId/upload` - Upload a file
- `DELETE /api/files/:bucketId` - Delete a file
- `GET /api/files/:bucketId/download` - Download a file
- `POST /api/files/:bucketId/copy` - Copy a file

## Configuration

### S3 Providers

#### AWS S3
- **Provider**: `aws`
- **Region**: AWS region (e.g., `us-east-1`)
- **Endpoint**: Leave empty
- **Access Key**: AWS Access Key ID
- **Secret Key**: AWS Secret Access Key

#### Wasabi
- **Provider**: `wasabi`
- **Region**: Wasabi region (e.g., `us-east-1`)
- **Endpoint**: `https://s3.wasabisys.com`
- **Access Key**: Wasabi Access Key
- **Secret Key**: Wasabi Secret Key

#### MinIO
- **Provider**: `minio`
- **Region**: `us-east-1` (or your region)
- **Endpoint**: `http://minio:9000`
- **Access Key**: MinIO Access Key
- **Secret Key**: MinIO Secret Key

#### DigitalOcean Spaces
- **Provider**: `digitalocean`
- **Region**: Space region (e.g., `nyc3`)
- **Endpoint**: `https://nyc3.digitaloceanspaces.com`
- **Access Key**: Spaces Key
- **Secret Key**: Spaces Secret Key

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

For issues, questions, or suggestions, please create an issue on the GitHub repository.
