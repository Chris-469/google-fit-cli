/**
 * Mock Google Fit API responses
 * Realistic sample data for testing without hitting real API
 */

/**
 * Generate mock sleep data for a date range
 */
export function generateMockSleep(daysAgo = 7) {
  const sessions = [];
  const now = Date.now();
  
  for (let i = 0; i < daysAgo; i++) {
    const dayMs = i * 24 * 60 * 60 * 1000;
    const sleepStart = now - dayMs - (10 * 60 * 60 * 1000); // 10 PM
    const sleepDuration = (6.5 + Math.random() * 2) * 60 * 60 * 1000; // 6.5-8.5 hours
    
    sessions.push({
      id: `sleep_session_${i}`,
      name: 'Sleep',
      startTimeMillis: sleepStart.toString(),
      endTimeMillis: (sleepStart + sleepDuration).toString(),
      activityType: 72, // Sleep activity type
      segments: [
        {
          segmentType: 'LIGHT',
          startTimeMillis: sleepStart.toString(),
          endTimeMillis: (sleepStart + sleepDuration * 0.4).toString()
        },
        {
          segmentType: 'DEEP',
          startTimeMillis: (sleepStart + sleepDuration * 0.4).toString(),
          endTimeMillis: (sleepStart + sleepDuration * 0.65).toString()
        },
        {
          segmentType: 'REM',
          startTimeMillis: (sleepStart + sleepDuration * 0.65).toString(),
          endTimeMillis: (sleepStart + sleepDuration * 0.85).toString()
        },
        {
          segmentType: 'LIGHT',
          startTimeMillis: (sleepStart + sleepDuration * 0.85).toString(),
          endTimeMillis: (sleepStart + sleepDuration).toString()
        }
      ]
    });
  }
  
  return { sessions };
}

/**
 * Generate mock activity data (steps, distance, calories)
 */
export function generateMockActivity(daysAgo = 7) {
  const dataPoints = [];
  const now = Date.now();
  
  for (let i = 0; i < daysAgo; i++) {
    const dayMs = i * 24 * 60 * 60 * 1000;
    const dayStart = now - dayMs - (12 * 60 * 60 * 1000); // Noon
    
    const steps = Math.floor(5000 + Math.random() * 10000); // 5k-15k steps
    const distance = steps * 0.75; // ~0.75 meters per step
    const calories = Math.floor(steps * 0.04); // ~0.04 cal per step
    
    dataPoints.push({
      date: new Date(dayStart).toISOString().split('T')[0],
      steps: steps,
      distance: Math.round(distance),
      calories: calories,
      activeMinutes: Math.floor(30 + Math.random() * 90), // 30-120 active minutes
      startTimeMillis: dayStart.toString(),
      endTimeMillis: (dayStart + 24 * 60 * 60 * 1000).toString()
    });
  }
  
  return { dataPoints };
}

/**
 * Generate mock heart rate data
 */
export function generateMockHeartRate(daysAgo = 7) {
  const dataPoints = [];
  const now = Date.now();
  
  for (let i = 0; i < daysAgo; i++) {
    const dayMs = i * 24 * 60 * 60 * 1000;
    const dayStart = now - dayMs - (12 * 60 * 60 * 1000);
    
    // Generate hourly heart rate readings
    for (let hour = 0; hour < 24; hour++) {
      const timestamp = dayStart + (hour * 60 * 60 * 1000);
      const isNight = hour < 6 || hour > 22;
      const baseHr = isNight ? 55 : 70;
      const variance = isNight ? 5 : 20;
      const bpm = Math.floor(baseHr + Math.random() * variance);
      
      dataPoints.push({
        startTimeNanos: (timestamp * 1000000).toString(),
        endTimeNanos: ((timestamp + 60 * 60 * 1000) * 1000000).toString(),
        value: {
          fpVal: bpm
        }
      });
    }
  }
  
  return { dataPoints };
}

/**
 * Calculate stress estimate from heart rate data
 * Higher variability = lower stress (better)
 */
export function calculateStressEstimate(heartRateData) {
  if (!heartRateData.dataPoints || heartRateData.dataPoints.length === 0) {
    return null;
  }
  
  const bpmValues = heartRateData.dataPoints.map(dp => dp.value.fpVal);
  const avgBpm = bpmValues.reduce((a, b) => a + b, 0) / bpmValues.length;
  
  // Calculate heart rate variability (simplified)
  let sumSquaredDiff = 0;
  for (let i = 1; i < bpmValues.length; i++) {
    const diff = bpmValues[i] - bpmValues[i - 1];
    sumSquaredDiff += diff * diff;
  }
  const hrv = Math.sqrt(sumSquaredDiff / (bpmValues.length - 1));
  
  // Stress score: 0-100 (lower is better)
  // High average HR + low variability = high stress
  const stressScore = Math.min(100, Math.max(0, 
    (avgBpm - 60) * 2 - hrv * 5
  ));
  
  return {
    avgHeartRate: Math.round(avgBpm),
    heartRateVariability: Math.round(hrv * 10) / 10,
    stressScore: Math.round(stressScore),
    level: stressScore < 30 ? 'Low' : stressScore < 60 ? 'Moderate' : 'High'
  };
}

/**
 * Generate comprehensive mock summary
 */
export function generateMockSummary(daysAgo = 7) {
  const sleep = generateMockSleep(daysAgo);
  const activity = generateMockActivity(daysAgo);
  const heartRate = generateMockHeartRate(daysAgo);
  const stress = calculateStressEstimate(heartRate);
  
  // Calculate averages
  const avgSleepHours = sleep.sessions.reduce((sum, s) => {
    const duration = parseInt(s.endTimeMillis) - parseInt(s.startTimeMillis);
    return sum + (duration / (60 * 60 * 1000));
  }, 0) / sleep.sessions.length;
  
  const avgSteps = activity.dataPoints.reduce((sum, d) => sum + d.steps, 0) / activity.dataPoints.length;
  const avgCalories = activity.dataPoints.reduce((sum, d) => sum + d.calories, 0) / activity.dataPoints.length;
  
  return {
    period: `Last ${daysAgo} days`,
    sleep: {
      avgHoursPerNight: Math.round(avgSleepHours * 10) / 10,
      totalSessions: sleep.sessions.length
    },
    activity: {
      avgStepsPerDay: Math.round(avgSteps),
      avgCaloriesPerDay: Math.round(avgCalories),
      totalDays: activity.dataPoints.length
    },
    heartRate: stress,
    rawData: {
      sleep,
      activity,
      heartRate
    }
  };
}
