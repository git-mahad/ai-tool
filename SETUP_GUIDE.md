# OpenAI Integration Setup Guide

## Backend Setup

### 1. Install Dependencies
```bash
cd backend
npm install openai
```

### 2. Environment Configuration
Create a `.env` file in the backend directory:
```bash
OPENAI_API_KEY=your_actual_openai_api_key_here
```

**Important**: Replace `your_actual_openai_api_key_here` with your real OpenAI API key.

### 3. Start Backend Server
```bash
npm run start:dev
```
Backend will run on `http://localhost:3001`

## Frontend Setup

### 1. Start Frontend Server
```bash
cd client
npm run dev
```
Frontend will run on `http://localhost:5173`

## API Integration Details

### New Backend Endpoint
- **POST** `/files/ask`
- **Body**: `{ "question": "your question", "fileId": "file-uuid" }`
- **Response**: `{ "answer": "AI response", "relevantText": "extracted relevant content" }`

### Security Features
- ✅ OpenAI API key stored securely in backend environment
- ✅ No API key exposure in frontend
- ✅ Server-side text processing and filtering
- ✅ Relevant sentence extraction before sending to OpenAI

### Workflow
1. User uploads PDF/TXT file
2. Text is extracted and stored in database with unique ID
3. User asks a question
4. Frontend sends `{ question, fileId }` to backend
5. Backend retrieves stored text and sends relevant portions to OpenAI
6. AI response is returned to frontend and displayed

## Testing

1. Upload the `test-sample.txt` file
2. Wait for "Stored in database" confirmation
3. Ask questions like:
   - "What are the key features?"
   - "What can this tool do?"
   - "How does PDF extraction work?"

## Troubleshooting

- **"OPENAI_API_KEY environment variable is required"**: Add your API key to `.env` file
- **CORS errors**: Ensure backend is running on port 3001
- **"File not found"**: Make sure file is uploaded and stored before asking questions
