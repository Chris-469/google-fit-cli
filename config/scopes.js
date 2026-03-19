/**
 * Google Fit API Scopes
 * Read + Write permissions for full functionality
 */

export const SCOPES = [
  // Sleep data (REM, light, deep stages)
  'https://www.googleapis.com/auth/fitness.sleep.read',
  
  // Activity data (steps, distance, calories)
  'https://www.googleapis.com/auth/fitness.activity.read',
  
  // Activity WRITE - for adding workout sessions
  'https://www.googleapis.com/auth/fitness.activity.write',
  
  // Heart rate data (stress proxy)
  'https://www.googleapis.com/auth/fitness.heart_rate.read',
  
  // Body metrics (weight, BMI - optional but useful)
  'https://www.googleapis.com/auth/fitness.body.read',
  
  // Location data (for outdoor activities - optional)
  'https://www.googleapis.com/auth/fitness.location.read'
];

// Minimal scopes for initial setup (just sleep + activity)
export const MINIMAL_SCOPES = [
  'https://www.googleapis.com/auth/fitness.sleep.read',
  'https://www.googleapis.com/auth/fitness.activity.read'
];

// Human-readable scope descriptions for consent screen
export const SCOPE_DESCRIPTIONS = {
  'fitness.sleep.read': 'View your sleep data (duration, quality, stages)',
  'fitness.activity.read': 'View your activity data (steps, distance, calories)',
  'fitness.activity.write': 'Create and add workout sessions to your fitness data',
  'fitness.heart_rate.read': 'View your heart rate data',
  'fitness.body.read': 'View your body measurements',
  'fitness.location.read': 'View location data for outdoor activities'
};
