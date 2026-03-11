import React, { useState, useEffect } from 'react';
import { getAllExercises } from '../database';

export default function ExerciseLibraryScreen() {
  const [exercises, setExercises] = useState([]);
  const [selectedExercise, setSelectedExercise] = useState(null);

  useEffect(() => {
    loadExercises();
  }, []);

  const loadExercises = async () => {
    try {
      const allExercises = await getAllExercises();
      setExercises(allExercises);
    } catch (error) {
      console.error('Error loading exercises:', error);
    }
  };

  const groupedExercises = exercises.reduce((acc, exercise) => {
    if (!acc[exercise.workout_type]) {
      acc[exercise.workout_type] = [];
    }
    acc[exercise.workout_type].push(exercise);
    return acc;
  }, {});

  return (
    <div className="library-container">
      <h1 className="library-title">Exercise Library</h1>

      {Object.entries(groupedExercises).map(([workoutType, exercisesList]) => (
        <div key={workoutType} className="workout-section">
          <h2 className="workout-type-title">Workout {workoutType}</h2>

          {exercisesList.map((exercise) => (
            <div
              key={exercise.id}
              className={`library-exercise-card ${selectedExercise?.id === exercise.id ? 'selected' : ''}`}
              onClick={() => setSelectedExercise(selectedExercise?.id === exercise.id ? null : exercise)}
            >
              <div className="exercise-name">{exercise.name}</div>

              {selectedExercise?.id === exercise.id && (
                <div className="exercise-details">
                  <div className="details-title">Description:</div>
                  <div className="description">{exercise.description}</div>

                  <div className="details-title">Tips:</div>
                  <div className="tips">
                    • Maintain proper form throughout the movement<br />
                    • Control the weight on the way down (2-3 seconds)<br />
                    • Breathe out during the exertion phase<br />
                    • Rest 60-90 seconds between sets<br />
                    • Increase weight by 2.5 lbs when you complete all 5x5
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ))}

      <div className="info-section">
        <h3 className="info-title">StrongLifts 5x5 Program</h3>
        <p className="info-text">
          StrongLifts 5x5 is a simple but effective training program. You alternate between two
          workouts (A and B) three times per week with at least one rest day between sessions.
        </p>

        <h4 className="info-subtitle">Progression:</h4>
        <p className="info-text">
          • When you complete 5 sets of 5 reps with good form, add 2.5 lbs next workout<br />
          • If you fail to get 5 reps on a set, keep the same weight next workout<br />
          • If you fail 3 workouts in a row, reduce weight by 10% (deload)
        </p>

        <h4 className="info-subtitle">Schedule:</h4>
        <p className="info-text">
          Week 1: A, B, A<br />
          Week 2: B, A, B<br />
          Week 3: A, B, A<br />
          And so on...
        </p>
      </div>
    </div>
  );
}
