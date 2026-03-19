/**
 * Google Fit API client
 * Methods for fetching health data (sleep, activity, heart rate)
 * Currently uses mock data - ready to swap for real API calls
 */

import { google } from 'googleapis';
import chalk from 'chalk';
import { getAuthenticatedClient } from '../auth/oauth.js';
import {
  generateMockSleep,
  generateMockActivity,
  generateMockHeartRate,
  generateMockSummary,
  calculateStressEstimate
} from './mock-data.js';

const USE_MOCK_DATA = false; // Real API enabled

/**
 * Get sleep data for the past N days
 */
export async function getSleep(days = 7) {
  try {
    if (USE_MOCK_DATA) {
      console.log(chalk.blue('📝 Using mock sleep data'));
      return generateMockSleep(days);
    }
    
    const auth = await getAuthenticatedClient();
    const fitness = google.fitness({ version: 'v1', auth });
    
    const endTime = Date.now();
    const startTime = endTime - (days * 24 * 60 * 60 * 1000);
    
    const startDate = new Date(startTime).toISOString().split('T')[0];
    const endDate = new Date(endTime).toISOString().split('T')[0];
    console.log(chalk.dim(`Requesting sleep data: ${startDate} to ${endDate}`));
    
    // Fetch sleep sessions using the sessions API
    const response = await fitness.users.sessions.list({
      userId: 'me',
      startTime: new Date(startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      activityType: 72 // Sleep activity type
    });
    
    console.log(chalk.dim(`✓ Retrieved ${response.data.session?.length || 0} sleep sessions`));
    
    // If no sessions found, return empty result
    if (!response.data.session || response.data.session.length === 0) {
      console.log(chalk.yellow('No sleep sessions found for this period'));
      return { sessions: [] };
    }
    
    // Parse and format sleep sessions
    const sessions = response.data.session.map(session => ({
      id: session.id,
      name: session.name || 'Sleep',
      startTimeMillis: session.startTimeMillis,
      endTimeMillis: session.endTimeMillis,
      activityType: session.activityType,
      // Sleep segments (stages) are not always available from sessions API
      // Would need to query dataset for detailed sleep stages
      segments: [] // TODO: Fetch from com.google.sleep.segment dataset if needed
    }));
    
    return { sessions };
    
  } catch (error) {
    console.error(chalk.red(`❌ Failed to fetch sleep data: ${error.message}`));
    if (error.code === 403) {
      console.error(chalk.yellow('Tip: Ensure you have granted sleep data permissions'));
    }
    throw error;
  }
}

/**
 * Get activity data for the past N days
 */
export async function getActivity(days = 7) {
  try {
    if (USE_MOCK_DATA) {
      console.log(chalk.blue('📝 Using mock activity data'));
      return generateMockActivity(days);
    }
    
    const auth = await getAuthenticatedClient();
    const fitness = google.fitness({ version: 'v1', auth });
    
    const endTime = Date.now();
    const startTime = endTime - (days * 24 * 60 * 60 * 1000);
    
    const startDate = new Date(startTime).toISOString().split('T')[0];
    const endDate = new Date(endTime).toISOString().split('T')[0];
    console.log(chalk.dim(`Requesting activity data: ${startDate} to ${endDate}`));
    
    // Aggregate activity data by day
    const response = await fitness.users.dataset.aggregate({
      userId: 'me',
      requestBody: {
        aggregateBy: [
          { dataTypeName: 'com.google.step_count.delta' },
          { dataTypeName: 'com.google.active_minutes' }
        ],
        startTimeMillis: startTime.toString(),
        endTimeMillis: endTime.toString(),
        bucketByTime: { durationMillis: 86400000 } // 1 day buckets
      }
    });
    
    console.log(chalk.dim(`✓ Retrieved ${response.data.bucket?.length || 0} daily buckets`));
    
    // If no data, return empty result
    if (!response.data.bucket || response.data.bucket.length === 0) {
      console.log(chalk.yellow('No activity data found for this period'));
      return { dataPoints: [] };
    }
    
    // Parse and format activity data
    const dataPoints = response.data.bucket.map(bucket => {
      const startMs = parseInt(bucket.startTimeMillis);
      const date = new Date(startMs).toISOString().split('T')[0];
      
      let steps = 0;
      let activeMinutes = 0;
      
      // Extract values from each data type
      bucket.dataset?.forEach(dataset => {
        dataset.point?.forEach(point => {
          if (point.value && point.value.length > 0) {
            const dataTypeName = point.dataTypeName || '';
            const value = point.value[0].intVal ?? point.value[0].fpVal ?? 0;
            
            if (dataTypeName.includes('step_count')) {
              steps += Math.round(value);
            } else if (dataTypeName.includes('active_minutes')) {
              activeMinutes += Math.round(value);
            }
          }
        });
      });
      
      return {
        date,
        steps: Math.round(steps),
        activeMinutes: Math.round(activeMinutes),
        startTimeMillis: bucket.startTimeMillis,
        endTimeMillis: bucket.endTimeMillis
      };
    });
    
    return { dataPoints };
    
  } catch (error) {
    console.error(chalk.red(`❌ Failed to fetch activity data: ${error.message}`));
    if (error.code === 403) {
      console.error(chalk.yellow('Tip: Ensure you have granted activity data permissions'));
    }
    throw error;
  }
}

/**
 * Get heart rate data for the past N days
 */
export async function getHeartRate(days = 7) {
  try {
    if (USE_MOCK_DATA) {
      console.log(chalk.blue('📝 Using mock heart rate data'));
      return generateMockHeartRate(days);
    }
    
    const auth = await getAuthenticatedClient();
    const fitness = google.fitness({ version: 'v1', auth });
    
    const endTime = Date.now();
    const startTime = endTime - (days * 24 * 60 * 60 * 1000);
    
    const startDate = new Date(startTime).toISOString().split('T')[0];
    const endDate = new Date(endTime).toISOString().split('T')[0];
    console.log(chalk.dim(`Requesting heart rate data: ${startDate} to ${endDate}`));
    
    // Convert to nanoseconds for the dataset API
    const startTimeNanos = startTime * 1000000;
    const endTimeNanos = endTime * 1000000;
    
    // Fetch heart rate data from merged data source
    const dataSourceId = 'derived:com.google.heart_rate.bpm:com.google.android.gms:merge_heart_rate_bpm';
    const datasetId = `${startTimeNanos}-${endTimeNanos}`;
    
    const response = await fitness.users.dataSources.datasets.get({
      userId: 'me',
      dataSourceId: dataSourceId,
      datasetId: datasetId
    });
    
    console.log(chalk.dim(`✓ Retrieved ${response.data.point?.length || 0} heart rate readings`));
    
    // If no data, return empty result
    if (!response.data.point || response.data.point.length === 0) {
      console.log(chalk.yellow('No heart rate data found for this period'));
      return { dataPoints: [] };
    }
    
    // Format heart rate data points
    const dataPoints = response.data.point.map(point => ({
      startTimeNanos: point.startTimeNanos,
      endTimeNanos: point.endTimeNanos,
      value: {
        fpVal: point.value[0].fpVal
      }
    }));
    
    return { dataPoints };
    
  } catch (error) {
    console.error(chalk.red(`❌ Failed to fetch heart rate data: ${error.message}`));
    if (error.code === 403) {
      console.error(chalk.yellow('Tip: Ensure you have granted heart rate data permissions'));
    } else if (error.code === 404) {
      console.log(chalk.yellow('No heart rate data source found - may not have any recordings'));
      return { dataPoints: [] };
    }
    throw error;
  }
}

/**
 * Get comprehensive summary (all metrics)
 */
export async function getSummary(days = 7) {
  try {
    if (USE_MOCK_DATA) {
      console.log(chalk.blue('📝 Using mock summary data'));
      return generateMockSummary(days);
    }
    
    console.log(chalk.dim(`\nFetching comprehensive health summary...`));
    
    // Fetch all data types in parallel
    const [sleep, activity, heartRate] = await Promise.all([
      getSleep(days),
      getActivity(days),
      getHeartRate(days)
    ]);
    
    // Calculate sleep averages
    let avgSleepHours = 0;
    if (sleep.sessions && sleep.sessions.length > 0) {
      const totalSleepHours = sleep.sessions.reduce((sum, session) => {
        const duration = parseInt(session.endTimeMillis) - parseInt(session.startTimeMillis);
        return sum + (duration / (60 * 60 * 1000));
      }, 0);
      avgSleepHours = Math.round((totalSleepHours / sleep.sessions.length) * 10) / 10;
    }
    
    // Calculate activity averages
    let avgSteps = 0;
    let avgActiveMinutes = 0;
    if (activity.dataPoints && activity.dataPoints.length > 0) {
      const totalSteps = activity.dataPoints.reduce((sum, dp) => sum + dp.steps, 0);
      const totalActiveMinutes = activity.dataPoints.reduce((sum, dp) => sum + dp.activeMinutes, 0);
      avgSteps = Math.round(totalSteps / activity.dataPoints.length);
      avgActiveMinutes = Math.round(totalActiveMinutes / activity.dataPoints.length);
    }
    
    // Calculate heart rate stats and stress estimate
    const stressEstimate = calculateStressEstimate(heartRate);
    
    // Aggregate into summary
    return {
      period: `Last ${days} days`,
      sleep: {
        avgHoursPerNight: avgSleepHours,
        totalSessions: sleep.sessions?.length || 0
      },
      activity: {
        avgStepsPerDay: avgSteps,
        avgActiveMinutesPerDay: avgActiveMinutes,
        totalDays: activity.dataPoints?.length || 0
      },
      heartRate: stressEstimate,
      rawData: {
        sleep,
        activity,
        heartRate
      }
    };
    
  } catch (error) {
    console.error(chalk.red(`❌ Failed to fetch summary: ${error.message}`));
    throw error;
  }
}

/**
 * Format sleep data for display
 */
export function formatSleepData(sleepData) {
  if (!sleepData.sessions || sleepData.sessions.length === 0) {
    return 'No sleep data found';
  }
  
  let output = chalk.bold('\n💤 Sleep Data\n');
  output += '─'.repeat(50) + '\n';
  
  sleepData.sessions.forEach((session, idx) => {
    const start = new Date(parseInt(session.startTimeMillis));
    const end = new Date(parseInt(session.endTimeMillis));
    const durationHours = (end - start) / (60 * 60 * 1000);
    
    output += `\n${chalk.cyan(`Night ${idx + 1}`)} (${start.toLocaleDateString()})\n`;
    output += `  Duration: ${durationHours.toFixed(1)} hours\n`;
    output += `  Time: ${start.toLocaleTimeString()} → ${end.toLocaleTimeString()}\n`;
    
    if (session.segments && session.segments.length > 0) {
      output += `  Stages:\n`;
      session.segments.forEach(seg => {
        const segStart = new Date(parseInt(seg.startTimeMillis));
        const segEnd = new Date(parseInt(seg.endTimeMillis));
        const segDuration = ((segEnd - segStart) / (60 * 60 * 1000)).toFixed(1);
        output += `    • ${seg.segmentType}: ${segDuration}h\n`;
      });
    }
  });
  
  return output;
}

/**
 * Format activity data for display
 */
export function formatActivityData(activityData) {
  if (!activityData.dataPoints || activityData.dataPoints.length === 0) {
    return 'No activity data found';
  }
  
  let output = chalk.bold('\n🏃 Activity Data\n');
  output += '─'.repeat(50) + '\n';
  
  activityData.dataPoints.forEach(point => {
    output += `\n${chalk.cyan(point.date)}\n`;
    output += `  Steps: ${point.steps.toLocaleString()}\n`;
    output += `  Active: ${point.activeMinutes} minutes\n`;
  });
  
  return output;
}

/**
 * Format heart rate data for display
 */
export function formatHeartRateData(heartRateData) {
  if (!heartRateData.dataPoints || heartRateData.dataPoints.length === 0) {
    return 'No heart rate data found';
  }
  
  const bpmValues = heartRateData.dataPoints.map(dp => dp.value.fpVal);
  const avgBpm = Math.round(bpmValues.reduce((a, b) => a + b, 0) / bpmValues.length);
  const minBpm = Math.min(...bpmValues);
  const maxBpm = Math.max(...bpmValues);
  
  let output = chalk.bold('\n❤️  Heart Rate Data\n');
  output += '─'.repeat(50) + '\n';
  output += `\n  Average: ${avgBpm} bpm\n`;
  output += `  Range: ${minBpm} - ${maxBpm} bpm\n`;
  output += `  Readings: ${heartRateData.dataPoints.length}\n`;
  
  return output;
}

/**
 * Format summary data for display
 */
export function formatSummary(summary) {
  let output = chalk.bold.green('\n📊 Health Summary\n');
  output += '═'.repeat(50) + '\n';
  output += chalk.dim(`Period: ${summary.period}\n`);
  
  // Sleep
  output += chalk.bold('\n💤 Sleep\n');
  output += `  Average: ${summary.sleep.avgHoursPerNight} hours/night\n`;
  output += `  Sessions: ${summary.sleep.totalSessions}\n`;
  
  // Activity
  output += chalk.bold('\n🏃 Activity\n');
  output += `  Average steps: ${summary.activity.avgStepsPerDay.toLocaleString()}/day\n`;
  output += `  Average active time: ${summary.activity.avgActiveMinutesPerDay} minutes/day\n`;
  
  // Heart Rate & Stress
  if (summary.heartRate) {
    output += chalk.bold('\n❤️  Heart Rate & Stress\n');
    output += `  Average BPM: ${summary.heartRate.avgHeartRate}\n`;
    output += `  HRV: ${summary.heartRate.heartRateVariability}\n`;
    output += `  Stress level: ${summary.heartRate.level} (${summary.heartRate.stressScore}/100)\n`;
  }
  
  output += '\n' + '═'.repeat(50) + '\n';
  
  return output;
}
