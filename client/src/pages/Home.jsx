export default function Home() {
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-4xl font-bold text-gray-800 mb-6">Welcome to the Home Page</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-semibold text-blue-600 mb-3">File Upload</h2>
          <p className="text-gray-600 mb-4">Upload PDF or TXT file for Q/A with Ai chatbot like</p>
          <div className="flex space-x-2">
            <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">PDF</span>
            <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">TXT</span>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-semibold text-purple-600 mb-3">AI Chat</h2>
          <p className="text-gray-600 mb-4">Interactive chat interface with AI responses based on your uploaded documents.</p>
          <div className="flex space-x-2">
            <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm">AI Powered</span>
            <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm">Real-time</span>
          </div>
        </div>
      </div>
      <div className="mt-8 p-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg">
        <p className="text-center font-medium">If gradient then css is working </p>
      </div>
    </div>
  );
}
