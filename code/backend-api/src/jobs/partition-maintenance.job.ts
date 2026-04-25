import cron from 'node-cron';
import { getWriter } from '../config/database.js';
import { logger } from '../utils/logger.js';

export class PartitionMaintenanceJob {
    private task?: ReturnType<typeof cron.schedule>;

    /**
     * Start automated partition maintenance
     */
    start(): void {
        // Run monthly on the 1st at 1:00 AM
        this.task = cron.schedule('0 1 1 * *', async () => {
            logger.info('Starting scheduled partition maintenance');
            const tables = ['user_activity', 'search_history', 'job_views'];
            await this.addNextYearPartitions(tables);
        });

        logger.info('Partition maintenance job scheduled: 1st of every month at 1:00 AM');
    }

    /**
     * Stop automated partition maintenance
     */
    stop(): void {
        if (this.task) {
            this.task.stop();
        }
        logger.info('Partition maintenance job stopped');
    }

    /**
     * Automatically adds a new partition for the next year if it doesn't exist
     */
    async addNextYearPartitions(tables: string[]) {
        const pool = getWriter();
        const nextYear = new Date().getFullYear() + 1;
        const partitionName = `p${nextYear}`;
        const threshold = nextYear + 1;

        for (const table of tables) {
            try {
                logger.info(`Checking partitions for table: ${table}`);
                
                // Check if partition already exists
                const [partitions] = await pool.execute<any[]>(`
                    SELECT partition_name
                    FROM information_schema.partitions
                    WHERE table_schema = DATABASE()
                        AND table_name = ?
                        AND partition_name = ?
                `, [table, partitionName]);

                if (partitions.length > 0) {
                    logger.info(`Partition ${partitionName} already exists for table ${table}`);
                    continue;
                }

                logger.info(`Adding partition ${partitionName} to table ${table}...`);
                
                // Split p_future into new year partition + p_future
                await pool.query(`
                    ALTER TABLE ${table}
                    REORGANIZE PARTITION p_future INTO (
                        PARTITION ${partitionName} VALUES LESS THAN (${threshold}),
                        PARTITION p_future VALUES LESS THAN MAXVALUE
                    )
                `);
                
                logger.info(`✓ Successfully added partition ${partitionName} to ${table}`);
            } catch (error) {
                logger.error(`Failed to maintain partitions for ${table}:`, error);
            }
        }
    }
}

export const partitionMaintenanceJob = new PartitionMaintenanceJob();
