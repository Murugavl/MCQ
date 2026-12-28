import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { ToastContainer } from './components/ToastContainer';
import { Dashboard } from './pages/Dashboard';
import { DailyQuiz } from './pages/DailyQuiz';
import { Home } from './pages/Home';
import { StudyQA } from './pages/StudyQA';
import { AdminPanel } from './pages/AdminPanel';
import { StartQuiz } from './pages/StartQuiz';
import { QuizScreen } from './pages/QuizScreen';
import { Results } from './pages/Results';
import { Settings } from './pages/Settings';

const AppContent: React.FC = () => {
  const { currentPage } = useApp();

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <Home />;
      case 'dashboard':
        return <Dashboard />;
      case 'daily-quiz':
        return <DailyQuiz />;
      case 'study':
        return <StudyQA />;
      case 'start-quiz':
        return <StartQuiz />;
      case 'quiz':
        return <QuizScreen />;
      case 'results':
        return <Results />;
      case 'admin':
        return <AdminPanel />;
      case 'settings':
        return <Settings />;
      default:
        return <Home />;
    }
  };

  return (
    <Layout>
      {renderPage()}
      <ToastContainer />
    </Layout>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
