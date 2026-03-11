import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { initDatabase } from './database';
import HomeScreen from './screens/HomeScreen';
import WorkoutScreen from './screens/WorkoutScreen';
import ExerciseLibraryScreen from './screens/ExerciseLibraryScreen';
import CalendarScreen from './screens/CalendarScreen';
import './App.css';

function Navigation() {
  const location = useLocation();

  return (
    <nav className="bottom-nav">
      <Link to="/" className={`nav-button ${location.pathname === '/' ? 'active' : ''}`}>
        <div className="nav-icon">🏠</div>
        Home
      </Link>
      <Link to="/exercises" className={`nav-button ${location.pathname === '/exercises' ? 'active' : ''}`}>
        <div className="nav-icon">📚</div>
        Exercises
      </Link>
      <Link to="/progress" className={`nav-button ${location.pathname === '/progress' ? 'active' : ''}`}>
        <div className="nav-icon">📊</div>
        Progress
      </Link>
    </nav>
  );
}

function App() {
  const [isDbReady, setIsDbReady] = useState(false);

  useEffect(() => {
    async function loadDatabase() {
      try {
        await initDatabase();
        setIsDbReady(true);
      } catch (error) {
        console.error('Failed to initialize database:', error);
      }
    }
    loadDatabase();
  }, []);

  if (!isDbReady) {
    return (
      <div className="loading-container">
        <div>Loading...</div>
      </div>
    );
  }

  return (
    <Router>
      <div className="app">
        <div className="content">
          <Routes>
            <Route path="/" element={<HomeScreen />} />
            <Route path="/workout/:sessionId/:workoutType" element={<WorkoutScreen />} />
            <Route path="/exercises" element={<ExerciseLibraryScreen />} />
            <Route path="/progress" element={<CalendarScreen />} />
          </Routes>
        </div>
        <Navigation />
      </div>
    </Router>
  );
}

export default App;
