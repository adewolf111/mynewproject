import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Toasts from './components/Toasts.jsx';
import LibraryPage from './pages/LibraryPage.jsx';
import MergePage from './pages/MergePage.jsx';
import EditPage from './pages/EditPage.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container-xl py-4">
        <Routes>
          <Route path="/" element={<LibraryPage />} />
          <Route path="/merge" element={<MergePage />} />
          <Route path="/edit/:id" element={<EditPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Toasts />
    </>
  );
}
