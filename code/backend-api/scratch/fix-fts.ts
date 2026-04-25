import { getPool, closePool } from '../src/config/database.js';
async function main() {
    const pool = getPool();
    try {
        await pool.query('CREATE FULLTEXT INDEX idx_jobs_location_fts ON jobs(location)');
        console.log('Created idx_jobs_location_fts');
        await pool.query('CREATE FULLTEXT INDEX idx_jobs_title_desc_fts ON jobs(title, description)');
        console.log('Created idx_jobs_title_desc_fts');
    } catch (e) {
        console.error(e);
    } finally {
        await closePool();
    }
}
main();
