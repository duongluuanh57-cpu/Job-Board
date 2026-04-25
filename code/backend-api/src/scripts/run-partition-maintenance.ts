import { partitionMaintenanceJob } from '../jobs/partition-maintenance.job.js';
import { closePool } from '../config/database.js';

async function run() {
    const tables = ['user_activity', 'search_history', 'job_views'];
    await partitionMaintenanceJob.addNextYearPartitions(tables);
    await closePool();
}

run();
