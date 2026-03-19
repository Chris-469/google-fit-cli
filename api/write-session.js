/**
 * Google Fit Session Write API
 * Creates workout sessions in Google Fit
 */

import { google } from 'googleapis';
import { getAuthenticatedClient } from '../auth/oauth.js';
import chalk from 'chalk';

const fitness = google.fitness('v1');

/**
 * Create a workout session in Google Fit
 * 
 * @param {Object} workout - Parsed workout data
 * @param {string} workout.activity - Activity name
 * @param {number} workout.activityTypeId - Google Fit activity type ID
 * @param {number} workout.durationMinutes - Duration in minutes
 * @param {Date} workout.timestamp - When the workout occurred (default: now)
 * @param {number} workout.calories - Optional calories burned
 * @param {Object} workout.distance - Optional distance {value, unit}
 * @returns {Promise<Object>} - Session creation result
 */
export async function createWorkoutSession(workout) {
  const auth = await getAuthenticatedClient();
  
  // Calculate start and end times
  const endTime = workout.timestamp || new Date();
  const startTime = new Date(endTime.getTime() - (workout.durationMinutes * 60 * 1000));
  
  const startTimeMillis = startTime.getTime();
  const endTimeMillis = endTime.getTime();
  
  // Session ID format: unix timestamp + activity type
  const sessionId = `workout_${startTimeMillis}_${workout.activityTypeId}`;
  
  // Build session object
  const session = {
    id: sessionId,
    name: workout.activity || 'Workout',
    description: workout.notes || '',
    startTimeMillis: startTimeMillis,
    endTimeMillis: endTimeMillis,
    activityType: workout.activityTypeId,
    application: {
      packageName: 'com.openclaw.googlefit.cli',
      version: '1.0.0'
    }
  };
  
  console.log(chalk.blue('📤 Creating workout session...'));
  console.log(chalk.dim(`   Activity: ${workout.activity}`));
  console.log(chalk.dim(`   Duration: ${workout.durationMinutes} minutes`));
  console.log(chalk.dim(`   Start: ${startTime.toLocaleString()}`));
  console.log(chalk.dim(`   End: ${endTime.toLocaleString()}`));
  
  try {
    // Create the session
    const response = await fitness.users.sessions.update({
      auth: auth,
      userId: 'me',
      sessionId: sessionId,
      requestBody: session
    });
    
    console.log(chalk.green('✓ Session created successfully'));
    console.log(chalk.dim(`   Session ID: ${sessionId}`));
    
    // If calories are provided, add them as data points
    if (workout.calories) {
      await addCaloriesDataPoint(auth, sessionId, startTimeMillis, endTimeMillis, workout.calories);
    }
    
    // If distance is provided, add it as data points
    if (workout.distance) {
      await addDistanceDataPoint(auth, sessionId, startTimeMillis, endTimeMillis, workout.distance);
    }
    
    return {
      success: true,
      sessionId: sessionId,
      session: response.data
    };
    
  } catch (error) {
    console.error(chalk.red('❌ Failed to create session'));
    console.error(chalk.red(`   Error: ${error.message}`));
    throw error;
  }
}

/**
 * Add calories data point to a session
 */
async function addCaloriesDataPoint(auth, sessionId, startTimeNanos, endTimeNanos, calories) {
  const dataSourceId = `derived:com.google.calories.expended:com.openclaw.googlefit.cli:session_${sessionId}`;
  
  try {
    console.log(chalk.blue('📊 Adding calories data...'));
    
    await fitness.users.dataSources.datasets.patch({
      auth: auth,
      userId: 'me',
      dataSourceId: dataSourceId,
      datasetId: `${startTimeNanos}-${endTimeNanos}`,
      requestBody: {
        dataSourceId: dataSourceId,
        minStartTimeNs: startTimeNanos * 1000000, // Convert to nanoseconds
        maxEndTimeNs: endTimeNanos * 1000000,
        point: [{
          startTimeNanos: startTimeNanos * 1000000,
          endTimeNanos: endTimeNanos * 1000000,
          dataTypeName: 'com.google.calories.expended',
          value: [{
            fpVal: calories
          }]
        }]
      }
    });
    
    console.log(chalk.green(`✓ Added ${calories} calories to session`));
  } catch (error) {
    console.warn(chalk.yellow(`⚠️  Could not add calories: ${error.message}`));
  }
}

/**
 * Add distance data point to a session
 */
async function addDistanceDataPoint(auth, sessionId, startTimeNanos, endTimeNanos, distance) {
  const dataSourceId = `derived:com.google.distance.delta:com.openclaw.googlefit.cli:session_${sessionId}`;
  
  // Convert distance to meters
  const distanceMeters = distance.unit === 'miles' 
    ? distance.value * 1609.34 
    : distance.value * 1000;
  
  try {
    console.log(chalk.blue('📏 Adding distance data...'));
    
    await fitness.users.dataSources.datasets.patch({
      auth: auth,
      userId: 'me',
      dataSourceId: dataSourceId,
      datasetId: `${startTimeNanos}-${endTimeNanos}`,
      requestBody: {
        dataSourceId: dataSourceId,
        minStartTimeNs: startTimeNanos * 1000000,
        maxEndTimeNs: endTimeNanos * 1000000,
        point: [{
          startTimeNanos: startTimeNanos * 1000000,
          endTimeNanos: endTimeNanos * 1000000,
          dataTypeName: 'com.google.distance.delta',
          value: [{
            fpVal: distanceMeters
          }]
        }]
      }
    });
    
    console.log(chalk.green(`✓ Added ${distance.value} ${distance.unit} to session`));
  } catch (error) {
    console.warn(chalk.yellow(`⚠️  Could not add distance: ${error.message}`));
  }
}

/**
 * List recent workout sessions (for verification)
 */
export async function listRecentSessions(days = 7) {
  const auth = await getAuthenticatedClient();
  
  const endTime = new Date();
  const startTime = new Date(endTime.getTime() - (days * 24 * 60 * 60 * 1000));
  
  try {
    const response = await fitness.users.sessions.list({
      auth: auth,
      userId: 'me',
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString()
    });
    
    return response.data.session || [];
  } catch (error) {
    console.error(chalk.red('❌ Failed to list sessions'));
    throw error;
  }
}
