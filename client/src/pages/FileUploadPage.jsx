import React, { useRef, useState, useEffect } from "react";
import { Upload, FileText, MessageSquare, Send, Loader2, AlertCircle, File, HardDrive, Monitor, X } from "lucide-react";

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'text/plain'];

// Mock PDF.js functions for demo purposes
const mockExtractPDF = async (file) => {
  // Simulate PDF extraction delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  return `This is mock extracted text from ${file.name}. In a real implementation, this would contain the actual PDF content extracted using pdf.js library.`;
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
  const [uploadSource, setUploadSource] = useState(null);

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
    
    if (!ALLOWED_TYPES.includes(file.type)) {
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
    setUploadSource('computer');
  };

  const handleUploadFromComputer = () => {
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleUploadFromDrive = () => {
    setError('');
    const mockDriveFile = {
      name: 'sample-document.pdf',
      type: 'application/pdf',
      size: 524288 // 512 KB
    };
    
    setSelectedFile(mockDriveFile);
    setChatEnabled(true);
    setChat([]);
    setExtractedContent('');
    setUploadSource('drive');
  };

  const clearFile = () => {
    setSelectedFile(null);
    setChatEnabled(false);
    setChat([]);
    setExtractedContent('');
    setError('');
    setUploadSource(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const extractTextFromFile = async (file) => {
    setLoading(true);
    try {
      let text = '';
      
      if (file.type === 'application/pdf') {
        text = await mockExtractPDF(file);
      } else if (file.type === 'text/plain') {
        // For demo, create mock text content
        text = `This is mock extracted text from ${file.name}. In production, this would be the actual content of the text file.`;
      }
      
      setExtractedContent(text);
      return text;
    } catch (error) {
      throw new Error('Failed to extract text from file');
    } finally {
      setLoading(false);
    }
  };

const askHuggingFace = async (question, context) => {
  await new Promise(resolve => setTimeout(resolve, 1500));

  const lowerQuestion = question.toLowerCase();
  const lowerContext = context.toLowerCase();

  if (lowerContext.includes(lowerQuestion) || lowerQuestion.split(' ').some(word => lowerContext.includes(word))) {
    return {
      answer: `Based on the document "${selectedFile.name}", here is the information related to your question: "${question}".`
    };
  } else {
    return {
      answer: `Sorry, your question "${question}" does not seem to be related to the uploaded document "${selectedFile.name}".`
    };
  }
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
      if (!selectedFile) {
        throw new Error('No file selected. Please upload a file first.');
      }
      
      let fileContent = extractedContent;
      if (!fileContent) {
        fileContent = await extractTextFromFile(selectedFile);
      }
      
      if (fileContent) {
        const response = await askHuggingFace(currentQuestion, fileContent);
        const botMessage = {
          text: response.answer || 'I could not find an answer in the provided document.',
          sender: 'bot',
          timestamp: new Date()
        };
        setChat(prev => [...prev, botMessage]);
      } else {
        throw new Error('Failed to extract text from the file');
      }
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
                    
                    <button
                      onClick={handleUploadFromDrive}
                      className="flex items-center gap-2 px-6 py-3 bg-white text-blue-600 border-2 border-blue-600 rounded-lg hover:bg-blue-50 transition-colors duration-200 shadow-md hover:shadow-lg"
                    >
                      <HardDrive className="w-5 h-5" />
                      Upload from Drive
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
                          {formatFileSize(selectedFile.size)} • {uploadSource === 'drive' ? 'Google Drive' : 'Local File'}
                        </p>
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
                          <Loader2 className="w-5 h-5 animate-spin" />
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
