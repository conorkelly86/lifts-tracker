import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  getExercisesByWorkoutType,
  getSetsBySession,
  createSet,
  completeSet,
  completeSession,
  getLastWeightForExercise,
} from '../database';

export default function WorkoutScreen() {
  const { sessionId, workoutType } = useParams();
  const navigate = useNavigate();
  const [exercises, setExercises] = useState([]);
  const [exerciseStates, setExerciseStates] = useState({});
  const [isTimerVisible, setIsTimerVisible] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(60);
  const [timerInterval, setTimerInterval] = useState(null);

  useEffect(() => {
    loadWorkout();
  }, []);

  useEffect(() => {
    return () => {
      if (timerInterval) {
        clearInterval(timerInterval);
      }
    };
  }, [timerInterval]);

  const loadWorkout = async () => {
    try {
      const exercisesList = await getExercisesByWorkoutType(workoutType);
      setExercises(exercisesList);

      const initialStates = {};
      for (const exercise of exercisesList) {
        const lastWeight = await getLastWeightForExercise(exercise.id);
        initialStates[exercise.id] = {
          weight: lastWeight || 0,
          completedSets: [false, false, false, false, false],
          setIds: [null, null, null, null, null],
        };
      }

      const existingSets = await getSetsBySession(parseInt(sessionId));
      existingSets.forEach((set) => {
        if (initialStates[set.exercise_id]) {
          initialStates[set.exercise_id].completedSets[set.set_number - 1] = set.completed === 1;
          initialStates[set.exercise_id].setIds[set.set_number - 1] = set.id;
          if (set.weight) {
            initialStates[set.exercise_id].weight = set.weight;
          }
        }
      });

      setExerciseStates(initialStates);
    } catch (error) {
      console.error('Error loading workout:', error);
    }
  };

  const handleSetPress = async (exerciseId, setIndex) => {
    const state = exerciseStates[exerciseId];
    if (!state.weight || state.weight <= 0) {
      alert('Please enter the weight first');
      return;
    }

    try {
      const isCompleted = state.completedSets[setIndex];

      if (!isCompleted) {
        let setId = state.setIds[setIndex];
        if (!setId) {
          setId = await createSet(parseInt(sessionId), exerciseId, setIndex + 1, state.weight);
        }
        await completeSet(setId);

        const newCompletedSets = [...state.completedSets];
        newCompletedSets[setIndex] = true;
        const newSetIds = [...state.setIds];
        newSetIds[setIndex] = setId;

        setExerciseStates({
          ...exerciseStates,
          [exerciseId]: {
            ...state,
            completedSets: newCompletedSets,
            setIds: newSetIds,
          },
        });

        startRestTimer();
      }
    } catch (error) {
      console.error('Error completing set:', error);
    }
  };

  const startRestTimer = (duration = 60) => {
    if (timerInterval) {
      clearInterval(timerInterval);
    }
    setTimerSeconds(duration);
    setIsTimerVisible(true);

    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsTimerVisible(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    setTimerInterval(interval);
  };

  const stopTimer = () => {
    if (timerInterval) {
      clearInterval(timerInterval);
    }
    setIsTimerVisible(false);
  };

  const handleWeightChange = (exerciseId, weight) => {
    setExerciseStates({
      ...exerciseStates,
      [exerciseId]: {
        ...exerciseStates[exerciseId],
        weight: parseFloat(weight) || 0,
      },
    });
  };

  const isWorkoutComplete = () => {
    return exercises.every((exercise) => {
      const state = exerciseStates[exercise.id];
      return state && state.completedSets.every((completed) => completed);
    });
  };

  const handleCompleteWorkout = async () => {
    if (!isWorkoutComplete()) {
      const confirmed = window.confirm("You haven't finished all sets. Complete the workout anyway?");
      if (!confirmed) return;
    }

    await completeSession(parseInt(sessionId));
    alert('Great job! Workout completed!');
    navigate('/');
  };

  return (
    <div className="workout-container">
      <div className="workout-header">
        <div className="workout-header-title">Workout {workoutType}</div>
        <button onClick={handleCompleteWorkout} className="complete-button">
          Complete
        </button>
      </div>

      <div>
        {exercises.map((exercise) => {
          const state = exerciseStates[exercise.id] || {
            weight: 0,
            completedSets: [false, false, false, false, false],
          };

          return (
            <div key={exercise.id} className="exercise-card">
              <div className="exercise-name">{exercise.name}</div>
              <div className="exercise-description">{exercise.description}</div>

              <div className="weight-container">
                <label className="weight-label">Weight (lbs):</label>
                <input
                  type="number"
                  className="weight-input"
                  value={state.weight}
                  onChange={(e) => handleWeightChange(exercise.id, e.target.value)}
                />
              </div>

              <div className="sets-container">
                {state.completedSets.map((completed, setIndex) => (
                  <div
                    key={setIndex}
                    className={`set-dot ${completed ? 'completed' : ''}`}
                    onClick={() => handleSetPress(exercise.id, setIndex)}
                  >
                    <div className={`set-number ${completed ? 'completed' : ''}`}>
                      {setIndex + 1}
                    </div>
                  </div>
                ))}
              </div>

              <div className="set-count-text">
                {state.completedSets.filter((c) => c).length} / 5 sets completed
              </div>
            </div>
          );
        })}
      </div>

      {isTimerVisible && (
        <div className="modal-overlay" onClick={stopTimer}>
          <div className="timer-modal" onClick={(e) => e.stopPropagation()}>
            <div className="timer-title">Rest Timer</div>
            <div className="timer-text">{timerSeconds}s</div>

            <div className="timer-buttons">
              <button className="timer-button" onClick={() => startRestTimer(30)}>
                30s
              </button>
              <button className="timer-button" onClick={() => startRestTimer(60)}>
                1min
              </button>
              <button className="timer-button" onClick={() => startRestTimer(90)}>
                90s
              </button>
            </div>

            <button className="close-timer-button" onClick={stopTimer}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
