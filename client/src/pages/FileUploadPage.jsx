import React, { useRef, useState } from "react";
import OrbitProgress from "../components/OrbitProgress";
import GoogleDrivePicker from "../components/GoogleDrivePicker";

import * as pdfjsLib from "pdfjs-dist";
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';


const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'text/plain'];

export default function FileUploadPage() {
  const fileInputRef = useRef(null);
  const [error, setError] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [chatEnabled, setChatEnabled] = useState(false);
  const [chat, setChat] = useState([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    setError('');
    const file = e.target.files[0];
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Only PDF and TXT files are allowed.');
      setSelectedFile(null);
      setChatEnabled(false);
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('File size must be less than 2MB.');
      setSelectedFile(null);
      setChatEnabled(false);
      return;
    }
    setSelectedFile(file);
    setChatEnabled(true);
    setChat([]);
  };

  const handleUploadFromComputer = () => {
    setError('');
    fileInputRef.current.value = '';
    fileInputRef.current.click();
  };

  const handleUploadFromDrive = () => {
    setError('');
    if (window.__openGoogleDrivePicker) {
      window.__openGoogleDrivePicker();
    } else {
      setError('Google Drive Picker not ready. Please try again in a moment.');
    }
  };

  // Handle file picked from Google Drive
  const handleDriveFilePicked = ({ name, mimeType, size, getFileContent }) => {
    if (!ALLOWED_TYPES.includes(mimeType)) {
      setError('Only PDF and TXT files are allowed.');
      setSelectedFile(null);
      setChatEnabled(false);
      return;
    }
    if (size > MAX_FILE_SIZE) {
      setError('File size must be less than 2MB.');
      setSelectedFile(null);
      setChatEnabled(false);
      return;
    }
    // Create a File-like object for consistency
    setSelectedFile({ name, type: mimeType, size, getFileContent });
    setChatEnabled(true);
    setChat([]);
  };

  // Handle Google Drive errors
  const handleDriveError = (msg) => {
    setError(msg);
  };

  // Helper: Extract text from PDF using pdfjs-dist
  const extractTextFromPDF = async (file) => {
    setLoading(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;

      let text = '';
      const numPages = pdf.numPages;
      
      // Process pages in sequence to avoid memory issues
      for (let i = 1; i <= numPages; i++) {
        try {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const pageText = content.items
            .map(item => item.str || '')
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
          
          text += pageText + '\n\n';
          
          // Clean up page resources
          page.cleanup();
        } catch (pageError) {
          console.error(`Error processing page ${i}:`, pageError);
          // Continue with next page even if one page fails
          continue;
        }
      }
      
      if (!text.trim()) {
        throw new Error('No text could be extracted from the PDF. The file might be scanned or contain only images.');
      }
      
      // Clean up document resources
      await pdf.destroy();
      return text.trim();
    } catch (error) {
      console.error('Error extracting text from PDF:', error);
      throw new Error(error.message || 'Failed to process PDF. The file might be corrupted, password protected, or in an unsupported format.');
    } finally {
      setLoading(false);
    }
  };

  // Helper: Extract text from TXT using FileReader
  const extractTextFromTXT = (file) => {
    setLoading(true);
    return new Promise((resolve, reject) => {
      if (!file) {
        setLoading(false);
        reject(new Error('No file provided'));
        return;
      }
      
      const reader = new FileReader();
      
      reader.onload = (event) => {
        try {
          const text = event.target.result;
          if (!text || !text.trim()) {
            throw new Error('The text file is empty.');
          }
          resolve(text.trim());
        } catch (error) {
          console.error('Error processing text file:', error);
          reject(new Error('Failed to process the text file. It might be corrupted or in an unsupported format.'));
        } finally {
          setLoading(false);
        }
      };
      
      reader.onerror = (error) => {
        console.error('FileReader error:', error);
        setLoading(false);
        reject(new Error('Failed to read the text file. Please try again.'));
      };
      
      reader.onabort = () => {
        setLoading(false);
        reject(new Error('File reading was aborted.'));
      };
      
      reader.readAsText(file);
    });
  };

  // Helper: Extract text from Google Drive file
  const extractTextFromDriveFile = async (file) => {
    setLoading(true);
    try {
      if (!file || !file.getFileContent) {
        throw new Error('Invalid file object or missing getFileContent method');
      }

      if (file.type === 'application/pdf') {
        const buffer = await file.getFileContent('arraybuffer');
        if (!buffer) {
          throw new Error('Failed to read PDF content from Google Drive');
        }
        
        const pdf = await pdfjsLib.getDocument({ 
          data: buffer,
          cMapUrl: 'https://unpkg.com/pdfjs-dist@3.11.174/cmaps/',
          cMapPacked: true,
        }).promise;
        
        let text = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          try {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            const pageText = content.items
              .map(item => item.str || '')
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim();
            
            text += pageText + '\n\n';
            
            // Clean up page resources
            page.cleanup();
          } catch (pageError) {
            console.error(`Error processing PDF page ${i}:`, pageError);
            // Continue with next page even if one page fails
            continue;
          }
        }
        
        if (!text.trim()) {
          throw new Error('No text could be extracted from the PDF. The file might be scanned or contain only images.');
        }
        
        // Clean up document resources
        await pdf.destroy();
        return text.trim();
      } else if (file.type === 'text/plain') {
        const text = await file.getFileContent('text');
        if (!text || !text.trim()) {
          throw new Error('The text file is empty.');
        }
        return text.trim();
      } else {
        throw new Error('Unsupported file type. Only PDF and text files are supported.');
      }
    } catch (error) {
      console.error('Error processing Google Drive file:', error);
      throw new Error(`Failed to process file from Google Drive: ${error.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const getHfApiKey = () => {
    return import.meta.env.VITE_REACT_APP_HF_API_KEY || '';
  };

  // Limit context size and add fetch timeout
  const askHuggingFace = async (question, context, apiKey) => {
    const endpoint = 'https://api-inference.huggingface.co/models/deepset/roberta-base-squad2';
    const headers = {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    };
    // Limit context to 2000 characters to avoid slow/failed requests
    const limitedContext = context.slice(0, 2000);
    const body = JSON.stringify({ question, context: limitedContext });
    // Add timeout (15s)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body,
        signal: controller.signal,
      });
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error('The request timed out. Please try again or use a smaller file.');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
    if (!response.ok) {
      throw new Error('API request failed');
    }
    return response.json();
  };

  // Main send handler
  const handleSend = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    
    const userMessage = { text: question, sender: 'user' };
    setChat(prev => [...prev, userMessage]);
    setLoading(true);
    setQuestion('');
    setError('');
    
    try {
      if (!selectedFile) {
        throw new Error('No file selected. Please upload a file first.');
      }

      // Extract text based on file type
      let fileContent = '';
      
      if (selectedFile.getFileContent) {
        // Handle Google Drive files
        fileContent = await extractTextFromDriveFile(selectedFile);
      } else if (selectedFile.type === 'application/pdf') {
        // Handle local PDF files
        fileContent = await extractTextFromPDF(selectedFile);
      } else if (selectedFile.type === 'text/plain') {
        // Handle local text files
        fileContent = await extractTextFromTXT(selectedFile);
      } else {
        throw new Error('Unsupported file type');
      }

      // If we successfully extracted text, use it as context for the question
      if (fileContent) {
        const apiKey = getHfApiKey();
        if (!apiKey) {
          throw new Error('Hugging Face API key not set. Please configure your API key.');
        }
        // Warn if file is very large
        if (fileContent.length > 2000) {
          setError('File is large. Only the first 2000 characters will be used for answering.');
        }
        const response = await askHuggingFace(question, fileContent, apiKey);
        const botMessage = { 
          text: response.answer || 'I could not find an answer in the provided document.', 
          sender: 'bot' 
        };
        setChat(prev => [...prev, botMessage]);
      } else {
        throw new Error('Failed to extract text from the file');
      }
    } catch (error) {
      console.error('Error processing your request:', error);
      const errorMessage = { 
        text: `Error: ${error.message || 'Failed to process your request. Please try again.'}`, 
        sender: 'bot' 
      };
      setChat(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
      <div className="bg-white shadow-md rounded-lg p-8 w-full max-w-md">
        {/* Google Drive Picker logic (no UI) */}
        <GoogleDrivePicker
          onFilePicked={handleDriveFilePicked}
          onError={handleDriveError}
          allowedTypes={ALLOWED_TYPES}
          maxSize={MAX_FILE_SIZE}
        />
        <h2 className="text-2xl font-bold mb-6 text-center">Upload a File</h2>
        <div className="flex flex-col gap-4">
          <button
            className="bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition"
            onClick={handleUploadFromDrive}
            type="button"
          >
            Upload from Drive
          </button>
          <button
            className="bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 transition"
            onClick={handleUploadFromComputer}
            type="button"
          >
            Upload from Computer
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt"
            className="hidden"
            onChange={handleFileChange}
          />
          {selectedFile && (
            <div className="text-sm text-gray-700 mt-2">
              Selected file: <span className="font-medium">{selectedFile.name}</span>
            </div>
          )}
          {error && (
            <div className="text-red-600 text-sm mt-2">{error}</div>
          )}
        </div>
        {/* Chat inteface */}
        {chatEnabled && (
          <div className="mt-8">
            <h3 className="text-lg font-semibold mb-2">Ask about you file</h3>
            <div className="border rounded p-3 h-64 overflow-y-auto bg-gray-50 mb-2 flex flex-col gap-2">
              {chat.length === 0 && (
                <div className="text-gray-400 text-sm">No messages yet. Ask a question about your file.</div>
              )}
              {chat.map((msg, idx) => (
                <div key={idx} className={msg.role === 'user' ? 'text-right' : 'text-left'}>
                  <span className={msg.role === 'user' ? 'inline-block bg-blue-100 text-blue-800 rounded px-3 py-1 my-1' : 'inline-block bg-gray-200 text-gray-800 rounded px-3 py-1 my-1'}>
                    {msg.text}
                  </span>
                </div>
              ))}
              {loading && (
                <div className="flex justify-center mt-2"><OrbitProgress variant="track-disc" speedPlus="2" easing="linear" /></div>
              )}
            </div>
            <form className="flex gap-2" onSubmit={handleSend}>
              <input
                type="text"
                className="flex-1 border rounded px-3 py-2 focus:outline-none focus:ring focus:border-blue-300"
                placeholder="Type your question..."
                value={question}
                onChange={e => setQuestion(e.target.value)}
                disabled={loading}
                autoFocus
              />
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
                disabled={loading || !question.trim()}
              >
                Send
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
