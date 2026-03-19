/**
 * Natural language workout parser
 * Converts natural language descriptions into structured workout data
 * 
 * Examples:
 *   "90 min BJJ, intense"
 *   "30 min run, 5km"
 *   "45 min gym session"
 *   "2 hour hiking trip"
 */

import { getActivityTypeId } from '../config/activity-types.js';

/**
 * Parse a natural language workout description
 * Returns: { activity, duration, distance?, calories?, intensity?, notes? }
 */
export function parseWorkoutDescription(description) {
  const result = {
    activity: null,
    activityTypeId: null,
    durationMinutes: null,
    distance: null,
    calories: null,
    intensity: null,
    notes: description,
    timestamp: new Date()
  };

  if (!description || typeof description !== 'string') {
    throw new Error('Workout description must be a non-empty string');
  }

  const text = description.toLowerCase().trim();

  // Extract duration (e.g., "90 min", "1.5 hours", "2h 30m")
  const durationMatch = text.match(/(\d+(?:\.\d+)?)\s*(min|minute|h|hour|hrs)?/i);
  if (durationMatch) {
    let mins = parseFloat(durationMatch[1]);
    const unit = durationMatch[2]?.toLowerCase() || '';

    if (unit.startsWith('h')) {
      mins = mins * 60;
    }
    result.durationMinutes = Math.round(mins);
  }

  // Extract distance (e.g., "5km", "3 miles")
  const distanceMatch = text.match(/(\d+(?:\.\d+)?)\s*(km|k|mile|mi)/i);
  if (distanceMatch) {
    let distance = parseFloat(distanceMatch[1]);
    const unit = distanceMatch[2]?.toLowerCase() || '';
    result.distance = {
      value: distance,
      unit: unit.includes('mi') ? 'miles' : 'km'
    };
  }

  // Extract calories (e.g., "300 cal", "400 calories")
  const caloriesMatch = text.match(/(\d+)\s*(cal|calorie)/i);
  if (caloriesMatch) {
    result.calories = parseInt(caloriesMatch[1]);
  }

  // Extract intensity (intense, easy, moderate, hard, light)
  const intensityMatch = text.match(/(intense|hard|moderate|easy|light|vigorous|leisurely)/i);
  if (intensityMatch) {
    result.intensity = normalizeIntensity(intensityMatch[1].toLowerCase());
  }

  // Detect activity type from description
  // Try to find the activity name (usually first meaningful word)
  const activityMatch = extractActivityType(text);
  if (activityMatch) {
    result.activity = activityMatch;
    result.activityTypeId = getActivityTypeId(activityMatch);
  } else {
    throw new Error(
      `Could not determine activity type from description: "${description}". ` +
      `Please include an activity name like "running", "cycling", "gym", "bjj", etc.`
    );
  }

  return result;
}

/**
 * Extract activity type from description text
 * Looks for common activity keywords
 */
function extractActivityType(text) {
  // Common activity keywords ordered by specificity
  const keywords = [
    'brazilian jiu-jitsu', 'jiu-jitsu', 'jiu jitsu', 'bjj',
    'weight training', 'strength training', 'weight lifting',
    'resistance training', 'crossfit', 'circuit training',
    'running', 'jogging',
    'cycling', 'biking',
    'swimming', 'swim',
    'walking', 'hiking',
    'rowing',
    'basketball', 'football', 'soccer', 'tennis', 'volleyball', 'badminton',
    'yoga', 'pilates', 'stretching',
    'martial arts', 'boxing', 'kickboxing', 'mma', 'judo', 'karate',
    'gym', 'workout', 'exercise', 'training'
  ];

  for (const keyword of keywords) {
    if (text.includes(keyword)) {
      return keyword;
    }
  }

  return null;
}

/**
 * Normalize intensity level to consistent value
 */
function normalizeIntensity(intensityText) {
  const intensityMap = {
    'intense': 'intense',
    'vigorous': 'intense',
    'hard': 'hard',
    'moderate': 'moderate',
    'easy': 'easy',
    'light': 'light',
    'leisurely': 'light'
  };

  return intensityMap[intensityText] || 'moderate';
}

/**
 * Estimate calories based on activity type and duration
 * Simple estimation based on MET values
 */
export function estimateCalories(activityTypeId, durationMinutes, bodyWeightKg = 70) {
  // Approximate MET (Metabolic Equivalent of Task) values for activities
  const metValues = {
    1: 8.0,    // cycling
    7: 4.0,    // walking
    8: 9.8,    // running
    11: 7.0,   // basketball
    21: 8.0,   // circuit training
    23: 7.0,   // cricket
    25: 5.0,   // elliptical
    27: 10.0,  // football
    28: 7.0,   // martial arts / BJJ
    32: 4.5,   // golf
    35: 6.0,   // hiking
    45: 1.3,   // meditation
    65: 3.0,   // pilates
    74: 6.0,   // rowing
    79: 10.0,  // soccer
    80: 8.0,   // stair climbing
    81: 2.3,   // stretching
    82: 8.0,   // swimming
    87: 7.3,   // tennis
    90: 6.0,   // volleyball
    96: 6.0,   // weight training
    104: 3.3,  // yoga
    108: 5.0   // other
  };

  const met = metValues[activityTypeId] || 5.0;
  const calories = Math.round((met * bodyWeightKg * durationMinutes) / 60);
  return calories;
}

/**
 * Format parsed workout data for display
 */
export function formatWorkout(parsed) {
  const lines = [
    `🏋️ Activity: ${parsed.activity || 'Unknown'}`,
    `⏱️  Duration: ${parsed.durationMinutes || '?'} minutes`
  ];

  if (parsed.distance) {
    lines.push(`📏 Distance: ${parsed.distance.value} ${parsed.distance.unit}`);
  }

  if (parsed.calories) {
    lines.push(`🔥 Calories: ${parsed.calories}`);
  }

  if (parsed.intensity) {
    lines.push(`💪 Intensity: ${parsed.intensity}`);
  }

  return lines.join('\n');
}
