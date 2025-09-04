# AI Document Q&A Tool

A React frontend with NestJS backend for uploading PDF/TXT files, extracting text content, and enabling Q&A functionality.

## Features Implemented

### ✅ File Upload & Text Extraction
- **PDF Text Extraction**: Uses `pdfjs-dist` to extract text from PDF files
- **TXT File Reading**: Direct text content extraction from TXT files
- **File Validation**: Only PDF and TXT files allowed, with size limits
- **Real-time Processing**: Text extraction happens in the browser

### ✅ Database Storage
- **File Metadata**: Stores file name, size, type, and upload date
- **Text Content**: Stores extracted text for Q&A functionality
- **Unique IDs**: Each file gets a unique UUID for identification
- **Database Structure**: In-memory storage with proper data models

### ✅ User Interface
- **Clean Upload Interface**: Drag & drop or click to upload
- **File Information Display**: Shows file details and storage status
- **Progress Indicators**: Loading states during processing
- **Error Handling**: Clear error messages for failed uploads

### ✅ Backend API
- **File Storage Endpoint**: `POST /files/store` for storing extracted content
- **File Retrieval**: `GET /files/:id` and `GET /files` endpoints
- **File Management**: `DELETE /files/:id` for cleanup
- **CORS Enabled**: Frontend-backend communication configured

## Project Structure

```
ai tool/
├── client/                 # React Frontend
│   ├── src/
│   │   ├── pages/
│   │   │   └── FileUploadPage.jsx    # Main upload interface
│   │   └── components/               # Reusable components
│   └── package.json                  # Frontend dependencies
├── backend/                # NestJS Backend
│   ├── src/
│   │   ├── file.controller.ts        # File API endpoints
│   │   ├── file.service.ts           # File storage logic
│   │   └── main.ts                   # Server configuration
│   └── package.json                  # Backend dependencies
└── test-sample.txt                   # Sample file for testing
```

## How to Run

### Backend (Port 3001)
```bash
cd backend
npm install
npm run start:dev
```

### Frontend (Port 5173)
```bash
cd client
npm install
npm run dev
```

## Usage

1. **Start both servers** (backend on 3001, frontend on 5173)
2. **Navigate to the upload page** in your browser
3. **Upload a PDF or TXT file** using the "Upload from Computer" button
4. **View file information** including storage confirmation
5. **Ask questions** about the uploaded document content
6. **Clear files** when done to reset the interface

## Database Schema

Each uploaded file is stored with:
- `id`: Unique UUID identifier
- `name`: Original filename
- `size`: File size in bytes
- `type`: MIME type (application/pdf or text/plain)
- `uploadDate`: Timestamp of upload
- `extractedText`: Full text content for Q&A

## API Endpoints

- `POST /files/store` - Store file metadata and extracted text
- `GET /files` - Get all stored files
- `GET /files/:id` - Get specific file by ID
- `DELETE /files/:id` - Delete file by ID

## Testing

Use the included `test-sample.txt` file to test the upload functionality.
