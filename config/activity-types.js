/**
 * Google Fit Activity Type Mappings
 * Maps common activity names to Google Fit activity type IDs
 * 
 * Full list: https://developers.google.com/fit/rest/v1/reference/activity-types
 */

export const ACTIVITY_TYPES = {
  // Martial Arts
  'bjj': 28, // Brazilian Jiu-Jitsu (martial_arts)
  'jiu-jitsu': 28,
  'jiu jitsu': 28,
  'brazilian jiu-jitsu': 28,
  'martial arts': 28,
  'boxing': 28,
  'kickboxing': 28,
  'mma': 28,
  'judo': 28,
  'karate': 28,
  
  // Gym & Strength
  'gym': 96, // Weight training
  'weights': 96,
  'weight training': 96,
  'strength training': 96,
  'lifting': 96,
  'resistance training': 96,
  'crossfit': 113,
  'circuit training': 21,
  
  // Cardio
  'running': 8,
  'run': 8,
  'jogging': 8,
  'jog': 8,
  'cycling': 1,
  'bike': 1,
  'biking': 1,
  'swimming': 82,
  'swim': 82,
  'walking': 7,
  'walk': 7,
  'hiking': 35,
  'hike': 35,
  'rowing': 74,
  'elliptical': 25,
  'stair climbing': 80,
  'stairs': 80,
  
  // Sports
  'football': 27,
  'soccer': 79,
  'basketball': 11,
  'tennis': 87,
  'badminton': 10,
  'volleyball': 90,
  'golf': 32,
  'cricket': 23,
  
  // Other
  'yoga': 104,
  'pilates': 65,
  'stretching': 81,
  'meditation': 45,
  'sleep': 72,
  'other': 108, // Generic activity
  'workout': 96 // Default to weight training
};

/**
 * Get Google Fit activity type ID from natural language input
 * Case-insensitive, handles variations
 */
export function getActivityTypeId(activityName) {
  const normalized = activityName.toLowerCase().trim();
  
  // Direct match
  if (ACTIVITY_TYPES[normalized] !== undefined) {
    return ACTIVITY_TYPES[normalized];
  }
  
  // Partial match (e.g., "running" in "running session")
  for (const [key, id] of Object.entries(ACTIVITY_TYPES)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return id;
    }
  }
  
  // Default to generic workout
  return ACTIVITY_TYPES['other'];
}

/**
 * Get human-readable activity name from type ID
 */
export function getActivityName(typeId) {
  const entry = Object.entries(ACTIVITY_TYPES).find(([_, id]) => id === typeId);
  return entry ? entry[0] : 'Unknown Activity';
}

/**
 * List all supported activity types (for help/autocomplete)
 */
export function listSupportedActivities() {
  const unique = new Set(Object.values(ACTIVITY_TYPES));
  const grouped = {};
  
  for (const [name, id] of Object.entries(ACTIVITY_TYPES)) {
    if (!grouped[id]) {
      grouped[id] = [];
    }
    grouped[id].push(name);
  }
  
  return Object.entries(grouped).map(([id, names]) => ({
    id: parseInt(id),
    names: names,
    primary: names[0]
  }));
}
