/**
 * Job Notification Service
 * Integration between Job Service and Notification Service
 * Sends notifications for job-related events
 */

import { notificationService } from './notification.service.js';
import { UserRepository } from '../repositories/user.repository.js';
import type { UserRow } from '../repositories/user.repository.js';
import type { JobResponse } from '../types/job.js';
import { logger } from '../utils/logger.js';

export class JobNotificationService {
  private userRepo: UserRepository;

  constructor() {
    this.userRepo = new UserRepository();
  }

  /**
   * Send job alert notifications to users who might be interested
   * This is a simplified version - in production, you'd have user preferences/subscriptions
   */
  async sendJobAlerts(job: JobResponse): Promise<void> {
    try {
      // Get all active users (simplified - in production, filter by preferences)
      const result = await this.userRepo.list(
        { limit: 1000 },
        { status: 'active' }
      );
      const users = result.data.filter((user: UserRow) => user.role === 'user');

      // Create notifications for interested users
      const notifications = users.map((user: UserRow) => ({
        user_id: user.id,
        type: 'job_alert' as const,
        title: 'New Job Match',
        message: `New ${job.title} position at ${job.company_name || 'Company'}`,
        data: {
          job_id: job.id,
          job_title: job.title,
          company_name: job.company_name || 'Company',
          location: job.location,
          salary_min: job.salary_min ?? 0,
          salary_max: job.salary_max ?? 0,
        },
      }));

      // Send notifications in bulk
      await notificationService.createBulk(notifications);

      logger.info(`Sent job alerts for job ${job.id} to ${notifications.length} users`);
    } catch (error) {
      logger.error(`Failed to send job alerts for job ${job.id}:`, error);
    }
  }

  /**
   * Send application status update notification
   */
  async sendApplicationStatusUpdate(
    userId: number,
    jobId: number,
    jobTitle: string,
    status: string
  ): Promise<void> {
    try {
      await notificationService.sendApplicationStatus(
        userId,
        jobId,
        jobTitle,
        status
      );

      logger.info(`Sent application status notification to user ${userId} for job ${jobId}`);
    } catch (error) {
      logger.error(`Failed to send application status notification:`, error);
    }
  }

  /**
   * Send job deadline reminder
   */
  async sendDeadlineReminder(job: JobResponse, daysLeft: number): Promise<void> {
    try {
      // This would typically be called by a scheduled job
      // Get users who have saved this job or shown interest
      
      const message = daysLeft === 1 
        ? `Last day to apply for ${job.title} at ${job.company_name || 'Company'}`
        : `${daysLeft} days left to apply for ${job.title} at ${job.company_name || 'Company'}`;

      // For demo purposes, we'll just log this
      // In production, you'd have a saved_jobs table or user_interests table
      logger.info(`Job deadline reminder: ${message}`);
      
    } catch (error) {
      logger.error(`Failed to send deadline reminder for job ${job.id}:`, error);
    }
  }

  /**
   * Send job update notification (when job details change)
   */
  async sendJobUpdateNotification(job: JobResponse, changes: string[]): Promise<void> {
    try {
      // Get users who have saved this job or applied to it
      // For demo purposes, we'll create a system notification
      
      const changesList = changes.join(', ');
      const message = `The job "${job.title}" has been updated. Changes: ${changesList}`;

      // In production, you'd notify specific users who are interested in this job
      logger.info(`Job update notification: ${message}`);
      
    } catch (error) {
      logger.error(`Failed to send job update notification for job ${job.id}:`, error);
    }
  }

  /**
   * Send bulk notifications for job recommendations
   */
  async sendJobRecommendations(userId: number, recommendedJobs: JobResponse[]): Promise<void> {
    try {
      if (recommendedJobs.length === 0) return;

      const jobTitles = recommendedJobs.slice(0, 3).map(job => job.title).join(', ');
      const message = recommendedJobs.length === 1
        ? `We found a job that matches your profile: ${jobTitles}`
        : `We found ${recommendedJobs.length} jobs that match your profile: ${jobTitles}${recommendedJobs.length > 3 ? ' and more' : ''}`;

      await notificationService.create({
        user_id: userId,
        type: 'job_alert',
        title: 'Job Recommendations',
        message,
        data: {
          job_ids: recommendedJobs.map(job => job.id),
          count: recommendedJobs.length,
        },
      });

      logger.info(`Sent job recommendations to user ${userId} (${recommendedJobs.length} jobs)`);
    } catch (error) {
      logger.error(`Failed to send job recommendations to user ${userId}:`, error);
    }
  }
}

// Export singleton instance
export const jobNotificationService = new JobNotificationService();
