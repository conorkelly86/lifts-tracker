import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRecentSessions, getSessionsForDate, createSession } from '../database';

export default function HomeScreen() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [nextWorkoutType, setNextWorkoutType] = useState('A');

  useEffect(() => {
    loadSessions();
    determineNextWorkout();
  }, []);

  const loadSessions = async () => {
    try {
      const recentSessions = await getRecentSessions(10);
      setSessions(recentSessions);
    } catch (error) {
      console.error('Error loading sessions:', error);
    }
  };

  const determineNextWorkout = async () => {
    try {
      const recentSessions = await getRecentSessions(1);
      if (recentSessions.length > 0 && recentSessions[0].completed) {
        setNextWorkoutType(recentSessions[0].workout_type === 'A' ? 'B' : 'A');
      } else if (recentSessions.length > 0) {
        setNextWorkoutType(recentSessions[0].workout_type);
      } else {
        setNextWorkoutType('A');
      }
    } catch (error) {
      console.error('Error determining next workout:', error);
    }
  };

  const startWorkout = async (workoutType) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const todaySessions = await getSessionsForDate(today);

      const incompleteSession = todaySessions.find(s => !s.completed);

      if (incompleteSession) {
        navigate(`/workout/${incompleteSession.id}/${incompleteSession.workout_type}`);
      } else {
        const sessionId = await createSession(workoutType);
        navigate(`/workout/${sessionId}/${workoutType}`);
      }
    } catch (error) {
      console.error('Error starting workout:', error);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  };

  return (
    <div className="home-container">
      <h1 className="home-title">StrongLifts 5x5</h1>
      <p className="home-subtitle">Dumbbell Edition</p>

      <div className="workout-buttons">
        <button
          className={`workout-button ${nextWorkoutType === 'A' ? 'next' : ''}`}
          onClick={() => startWorkout('A')}
        >
          <div className="workout-button-label">Workout A</div>
          {nextWorkoutType === 'A' && <div className="next-label">NEXT</div>}
          <div className="exercise-list">
            • Goblet Squats<br />
            • DB Bench Press<br />
            • One Arm DB Row
          </div>
        </button>

        <button
          className={`workout-button ${nextWorkoutType === 'B' ? 'next' : ''}`}
          onClick={() => startWorkout('B')}
        >
          <div className="workout-button-label">Workout B</div>
          {nextWorkoutType === 'B' && <div className="next-label">NEXT</div>}
          <div className="exercise-list">
            • DB Front Squats<br />
            • DB Overhead Press<br />
            • DB Romanian Deadlift
          </div>
        </button>
      </div>

      <h2 className="history-title">Recent Workouts</h2>

      {sessions.length === 0 ? (
        <div className="empty-text">No workouts yet. Start your first workout!</div>
      ) : (
        sessions.map((session) => (
          <div
            key={session.id}
            className="history-item"
            onClick={() => navigate(`/workout/${session.id}/${session.workout_type}`)}
          >
            <div className="history-item-header">
              <div className="history-item-title">Workout {session.workout_type}</div>
              <div className="history-item-date">{formatDate(session.date)}</div>
            </div>
            <div className="history-item-status">
              <div className={`status-dot ${session.completed ? 'completed' : 'incomplete'}`} />
              <div className="status-text">{session.completed ? 'Completed' : 'In Progress'}</div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
