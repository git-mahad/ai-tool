import React, { useRef, useState, useEffect } from "react";
import OrbitProgress from "../components/OrbitProgress";
import { Upload, FileText, MessageSquare, Send, Loader2, AlertCircle, File, Monitor, X } from "lucide-react";
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'text/plain', 'application/octet-stream'];


const extractPDFText = async (file) => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let text = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map(item => item.str).join(' ') + '\n';
    }
    return text.trim();
  } catch (error) {
    console.error('PDF extraction error:', error);
    throw new Error(`Failed to extract text from PDF: ${error.message}`);
  }
};
const getFileExtension = (name) => {
  const idx = name.lastIndexOf('.');
  return idx !== -1 ? name.slice(idx).toLowerCase() : '';
};



export default function FileUploadPage() {
  const fileInputRef = useRef(null);
  const chatScrollRef = useRef(null);
  const [error, setError] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [chatEnabled, setChatEnabled] = useState(false);
  const [chat, setChat] = useState([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [extractedContent, setExtractedContent] = useState('');
  const [storedFileId, setStoredFileId] = useState(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chat]);

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const handleFileChange = (e) => {
    setError('');
    const file = e.target.files[0];
    if (!file) return;

    const ext = getFileExtension(file.name);
    const isPdf = file.type === 'application/pdf' || ext === '.pdf';
    const isTxt = file.type === 'text/plain' || ext === '.txt';

    if (!(isPdf || isTxt)) {
      setError('Only PDF and TXT files are allowed.');
      setSelectedFile(null);
      setChatEnabled(false);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError(`File size must be less than ${formatFileSize(MAX_FILE_SIZE)}.`);
      setSelectedFile(null);
      setChatEnabled(false);
      return;
    }

    setSelectedFile(file);
    setChatEnabled(true);
    setChat([]);
    setExtractedContent('');

    (async () => {
      try {
        const result = await uploadToServer(file);
        if (result?.file?.id) {
          setStoredFileId(result.file.id);
        } else {
          await extractTextFromFile(file);
        }
      } catch (err) {
        try {
          await extractTextFromFile(file);
        } catch (innerErr) {
          setError(innerErr.message || err.message || 'Failed to process the selected file.');
          setChatEnabled(false);
          setSelectedFile(null);
        }
      }
    })();
  };

  const handleUploadFromComputer = () => {
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const uploadToServer = async (file) => {
    const form = new FormData();
    form.append('file', file);
    const response = await fetch('http://localhost:3001/files/upload', {
      method: 'POST',
      body: form
    });
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Upload failed');
      throw new Error(errorText || 'Upload failed');
    }
    const result = await response.json();
    return result;
  };

  const clearFile = () => {
    setSelectedFile(null);
    setChatEnabled(false);
    setChat([]);
    setExtractedContent('');
    setStoredFileId(null);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const fileToBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        const commaIndex = result.indexOf(',');
        resolve(commaIndex  !== -1 ? result.slice(commaIndex + 1) : result);
      } else {
        reject(new Error('Failed to read file as base64'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file as base64'));
    reader.readAsDataURL(file);
  });

  const storeFileInDatabase = async (file, extractedText) => {
    try {
      console.log('Storing file in database:', file.name);
      const fileBase64 = await fileToBase64(file);
      const response = await fetch('http://localhost:3001/files/store', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: file.name,
          size: file.size,
          type: file.type,
          extractedText: extractedText,
          fileBase64
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Server response:', errorText);
        throw new Error(`Failed to store file in database: ${response.status}`);
      }

      const result = await response.json();
      console.log('File stored successfully:', result);
      setStoredFileId(result.file.id);
      console.log('StoredFileId set to:', result.file.id);
    } catch (error) {
      console.error('Error storing file:', error);
      setError(`Failed to store file: ${error.message}`);
      throw error; // Re-throw to prevent Q&A from working without stored file
    }
  };

  const extractTextFromFile = async (file) => {
    setLoading(true);
    try {
      let text = '';
      console.log('Extracting text from file:', file.name, 'Type:', file.type);
      
      const ext = getFileExtension(file.name);
      if (file.type === 'application/pdf' || ext === '.pdf') {
        text = await extractPDFText(file);
      } else if (file.type === 'text/plain' || ext === '.txt') {
        text = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Failed to read text file.'));
          reader.readAsText(file);
        });
      } else {
        throw new Error(`Unsupported file type: ${file.type}`);
      }
      
      console.log('Extracted text length:', text.length);
      if (!text || text.trim().length === 0) {
        throw new Error('No text content found in the file');
      }
      
      setExtractedContent(text);
      
      // Store the file data in the backend
      await storeFileInDatabase(file, text);
      
      return text;
    } catch (error) {
      console.error('Text extraction error:', error);
      throw new Error(`Failed to extract text from file: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const askQuestion = async (question, fileId) => {
    const response = await fetch('http://localhost:3001/files/ask', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        question: question,
        fileId: fileId
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to get answer from server');
    }

    const data = await response.json();
    return data;
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    const currentQuestion = question;
    const userMessage = { text: currentQuestion, sender: 'user', timestamp: new Date() };
    setChat(prev => [...prev, userMessage]);
    setLoading(true);
    setQuestion('');
    setError('');

    try {
      if (!selectedFile || !storedFileId) {
        throw new Error('No file selected or file not stored. Please upload a file first.');
      }

      const response = await askQuestion(currentQuestion, storedFileId);
      const botMessage = {
        text: response.answer || "I couldn't find that in the provided document.",
        sender: 'bot',
        timestamp: new Date()
      };
      setChat(prev => [...prev, botMessage]);
    } catch (error) {
      const errorMessage = {
        text: `Error: ${error.message || 'Failed to process your request. Please try again.'}`,
        sender: 'bot',
        timestamp: new Date(),
        isError: true
      };
      setChat(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white">
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <FileText className="w-8 h-8" />
              Document Q&A Assistant
            </h1>
            <p className="mt-2 text-blue-100">Upload a document and ask questions about its content</p>
          </div>

          <div className="p-6">
            {/* File Upload Section */}
            {!selectedFile ? (
              <div className="space-y-4">
                <div className="text-center py-8">
                  <Upload className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <h2 className="text-xl font-semibold text-gray-700 mb-2">Upload Your Document</h2>
                  <p className="text-gray-500 mb-6">
                    Supported formats: PDF, TXT • Max size: {formatFileSize(MAX_FILE_SIZE)}
                  </p>

                  <div className="flex gap-4 justify-center">
                    <button
                      onClick={handleUploadFromComputer}
                      className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 shadow-md hover:shadow-lg"
                    >
                      <Monitor className="w-5 h-5" />
                      Upload from Computer
                    </button>
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>
            ) : (
              <div className="space-y-4">
                {/* File Info Card */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white rounded-lg shadow-sm">
                        <File className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">{selectedFile.name}</p>
                        <p className="text-sm text-gray-500">
                          {formatFileSize(selectedFile.size)} • {selectedFile.type}
                        </p>
                        {storedFileId && (
                          <p className="text-xs text-green-600 mt-1">
                            ✓ Stored in database (ID: {storedFileId.substring(0, 8)}...)
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={clearFile}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      title="Remove file"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Chat Interface */}
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                    <h3 className="font-semibold text-gray-700 flex items-center gap-2">
                      <MessageSquare className="w-5 h-5" />
                      Ask Questions About Your Document
                    </h3>
                  </div>

                  <div
                    ref={chatScrollRef}
                    className="h-96 overflow-y-auto p-4 bg-white"
                  >
                    {chat.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-gray-400">
                        <MessageSquare className="w-12 h-12 mb-3" />
                        <p className="text-center">No messages yet.<br />Ask a question about your document to get started.</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {chat.map((msg, idx) => (
                          <div
                            key={idx}
                            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[70%] rounded-lg px-4 py-2 ${
                                msg.sender === 'user'
                                  ? 'bg-blue-600 text-white'
                                  : msg.isError
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {msg.isError && (
                                <AlertCircle className="w-4 h-4 inline mr-2" />
                              )}
                              <p className="whitespace-pre-wrap">{msg.text}</p>
                              <p className={`text-xs mt-1 ${
                                msg.sender === 'user' ? 'text-blue-100' : 'text-gray-500'
                              }`}>
                                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                          </div>
                        ))}
                        {loading && (
                          <div className="flex justify-start">
                            <div className="bg-gray-100 rounded-lg px-4 py-3">
                              <Loader2 className="w-5 h-5 animate-spin text-gray-600" />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSend} className="border-t border-gray-200 p-4">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Type your question..."
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        disabled={loading}
                      />
                      <button
                        type="submit"
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors duration-200 flex items-center gap-2"
                        disabled={loading || !question.trim()}
                      >
                        {loading ? (
                          <OrbitProgress />
                        ) : (
                          <Send className="w-5 h-5" />
                        )}
                        Send
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}