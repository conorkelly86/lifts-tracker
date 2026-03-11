import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRecentSessions, getPersonalRecords } from '../database';

export default function CalendarScreen() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [personalRecords, setPersonalRecords] = useState([]);
  const [stats, setStats] = useState({
    totalWorkouts: 0,
    completedWorkouts: 0,
    currentStreak: 0,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const allSessions = await getRecentSessions(100);
      setSessions(allSessions);

      const prs = await getPersonalRecords();
      setPersonalRecords(prs);

      calculateStats(allSessions);
    } catch (error) {
      console.error('Error loading calendar data:', error);
    }
  };

  const calculateStats = (allSessions) => {
    const totalWorkouts = allSessions.length;
    const completedWorkouts = allSessions.filter((s) => s.completed).length;

    let currentStreak = 0;
    const sortedSessions = [...allSessions].sort(
      (a, b) => new Date(b.date) - new Date(a.date)
    );

    for (const session of sortedSessions) {
      if (session.completed) {
        currentStreak++;
      } else {
        break;
      }
    }

    setStats({
      totalWorkouts,
      completedWorkouts,
      currentStreak,
    });
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const groupSessionsByMonth = () => {
    const grouped = {};
    sessions.forEach((session) => {
      const date = new Date(session.date);
      const monthYear = date.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });
      if (!grouped[monthYear]) {
        grouped[monthYear] = [];
      }
      grouped[monthYear].push(session);
    });
    return grouped;
  };

  const groupedSessions = groupSessionsByMonth();

  return (
    <div className="calendar-container">
      <h1 className="calendar-title">Progress</h1>

      <div className="stats-container">
        <div className="stat-card">
          <div className="stat-value">{stats.totalWorkouts}</div>
          <div className="stat-label">Total Workouts</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.completedWorkouts}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.currentStreak}</div>
          <div className="stat-label">Current Streak</div>
        </div>
      </div>

      {personalRecords.length > 0 && (
        <div className="pr-section">
          <h2 className="section-title">Personal Records</h2>
          {personalRecords.map((pr) => (
            <div key={pr.id} className="pr-card">
              <div className="pr-exercise">{pr.exercise_name}</div>
              <div className="pr-details">
                <div className="pr-weight">{pr.weight} lbs</div>
                <div className="pr-date">{formatDate(pr.date)}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 className="section-title">Workout History</h2>

      {Object.keys(groupedSessions).length === 0 ? (
        <div className="empty-container">
          <div className="empty-text">No workouts yet.</div>
          <div className="empty-subtext">
            Start your first workout from the Home screen!
          </div>
        </div>
      ) : (
        Object.entries(groupedSessions).map(([monthYear, monthSessions]) => (
          <div key={monthYear} className="month-section">
            <h3 className="month-title">{monthYear}</h3>

            {monthSessions.map((session) => (
              <div
                key={session.id}
                className="session-card"
                onClick={() => navigate(`/workout/${session.id}/${session.workout_type}`)}
              >
                <div className="session-header">
                  <div className="session-workout-type">Workout {session.workout_type}</div>
                  <div className={`session-status ${session.completed ? 'completed' : 'incomplete'}`}>
                    {session.completed ? 'Completed' : 'In Progress'}
                  </div>
                </div>
                <div className="session-date">{formatDate(session.date)}</div>
                {session.notes && <div>{session.notes}</div>}
              </div>
            ))}
          </div>
        ))
      )}
    </div>
  );
}
