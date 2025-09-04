
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import LoadingSpinner from './components/LoadingSpinner';
import FileUploadPage from './pages/FileUploadPage';

const Home = lazy(() => import('./pages/Home'));
const NotFound = lazy(() => import('./pages/NotFound'));

function App() {
  return (
    <div className="min-h-screen">
      <ErrorBoundary>
        <Suspense fallback={<LoadingSpinner />}>
          <Router>
            <div className="p-4 bg-gray-100 min-h-screen">
              <nav className="mb-6 flex gap-4">
                <Link to="/" className="text-blue-600 hover:underline">Home</Link>
                <Link to="/upload" className="text-blue-600 hover:underline">File Upload</Link>
              </nav>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/upload" element={<FileUploadPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </div>
          </Router>
        </Suspense>
      </ErrorBoundary>
      <p className="bg-red-500 text-white p-4">If this is red, Tailwind is working!</p>
    </div>
  );
}

export default App;
