import Dexie from 'dexie';

const db = new Dexie('LiftsTrackerDB');

// Define schema
db.version(1).stores({
  exercises: '++id, name, description, workout_type',
  sessions: '++id, date, workout_type, completed, created_at',
  sets: '++id, session_id, exercise_id, set_number, weight, completed, timestamp',
  personal_records: '++id, exercise_id, weight, date'
});

export const initDatabase = async () => {
  try {
    await db.open();

    // Seed exercises if empty
    const count = await db.exercises.count();
    if (count === 0) {
      await db.exercises.bulkAdd([
        { name: 'Goblet Squats', description: 'Hold dumbbell vertically at chest height, squat down keeping chest up, drive through heels to stand.', workout_type: 'A' },
        { name: 'DB Bench Press', description: 'Lie on bench with dumbbells at chest level, press up until arms are straight, lower with control.', workout_type: 'A' },
        { name: 'One Arm DB Row', description: 'Place one hand and knee on bench, pull dumbbell to hip keeping back flat, alternate arms.', workout_type: 'A' },
        { name: 'DB Front Squats', description: 'Hold dumbbells at shoulder height, squat down keeping torso upright, drive up through heels.', workout_type: 'B' },
        { name: 'DB Overhead Press', description: 'Start with dumbbells at shoulder height, press overhead until arms straight, lower with control.', workout_type: 'B' },
        { name: 'DB Romanian Deadlift', description: 'Hold dumbbells in front of thighs, hinge at hips keeping back straight, lower to mid-shin, drive hips forward to stand.', workout_type: 'B' }
      ]);
      console.log('Exercises seeded');
    }
    console.log('Database initialized');
  } catch (error) {
    console.error('Database init error:', error);
    throw error;
  }
};

// Session operations
export const createSession = async (workoutType) => {
  const today = new Date().toISOString().split('T')[0];
  const id = await db.sessions.add({
    date: today,
    workout_type: workoutType,
    completed: 0,
    created_at: new Date().toISOString()
  });
  return id;
};

export const getSessionsForDate = async (date) => {
  return await db.sessions
    .where('date').equals(date)
    .reverse()
    .sortBy('created_at');
};

export const getRecentSessions = async (limit = 10) => {
  return await db.sessions
    .orderBy('date')
    .reverse()
    .limit(limit)
    .toArray();
};

export const completeSession = async (sessionId) => {
  await db.sessions.update(sessionId, { completed: 1 });
};

// Exercise operations
export const getExercisesByWorkoutType = async (workoutType) => {
  return await db.exercises
    .where('workout_type').equals(workoutType)
    .toArray();
};

export const getAllExercises = async () => {
  return await db.exercises.orderBy('workout_type').toArray();
};

// Set operations
export const createSet = async (sessionId, exerciseId, setNumber, weight) => {
  const id = await db.sets.add({
    session_id: sessionId,
    exercise_id: exerciseId,
    set_number: setNumber,
    weight: weight,
    completed: 0,
    timestamp: new Date().toISOString()
  });
  return id;
};

export const completeSet = async (setId) => {
  await db.sets.update(setId, {
    completed: 1,
    timestamp: new Date().toISOString()
  });
};

export const getSetsBySession = async (sessionId) => {
  const sets = await db.sets
    .where('session_id').equals(sessionId)
    .toArray();

  // Join with exercises
  const enrichedSets = await Promise.all(
    sets.map(async (set) => {
      const exercise = await db.exercises.get(set.exercise_id);
      return {
        ...set,
        exercise_name: exercise ? exercise.name : 'Unknown'
      };
    })
  );

  return enrichedSets.sort((a, b) => {
    if (a.exercise_id !== b.exercise_id) {
      return a.exercise_id - b.exercise_id;
    }
    return a.set_number - b.set_number;
  });
};

export const getLastWeightForExercise = async (exerciseId) => {
  const lastSet = await db.sets
    .where('exercise_id').equals(exerciseId)
    .and(set => set.completed === 1)
    .reverse()
    .sortBy('timestamp');

  return lastSet.length > 0 ? lastSet[0].weight : 0;
};

// Personal records
export const updatePersonalRecord = async (exerciseId, weight, date) => {
  const existing = await db.personal_records
    .where('exercise_id').equals(exerciseId)
    .first();

  if (!existing || weight > existing.weight) {
    if (existing) {
      await db.personal_records.update(existing.id, { weight, date });
    } else {
      await db.personal_records.add({ exercise_id: exerciseId, weight, date });
    }
  }
};

export const getPersonalRecords = async () => {
  const prs = await db.personal_records.toArray();

  // Join with exercises
  const enrichedPRs = await Promise.all(
    prs.map(async (pr) => {
      const exercise = await db.exercises.get(pr.exercise_id);
      return {
        ...pr,
        exercise_name: exercise ? exercise.name : 'Unknown'
      };
    })
  );

  return enrichedPRs.sort((a, b) => a.exercise_name.localeCompare(b.exercise_name));
};
