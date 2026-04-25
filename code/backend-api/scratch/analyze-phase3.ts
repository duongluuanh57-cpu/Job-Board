import { getPool, closePool } from '../src/config/database.js';

async function main() {
    const pool = getPool();
    try {
        console.log('--- Phase 3 Analysis ---');
        
        // 1. Check JSON columns
        console.log('\n[JSON Columns]');
        const [jsonCols] = await pool.execute(`
            SELECT table_name, column_name, data_type 
            FROM information_schema.columns 
            WHERE table_schema = DATABASE() AND data_type = 'json'
        `);
        console.table(jsonCols);

        // 2. Check Full-Text Indexes
        console.log('\n[Full-Text Indexes]');
        const [ftsIndexes] = await pool.execute(`
            SELECT table_name, index_name, column_name, index_type
            FROM information_schema.statistics
            WHERE table_schema = DATABASE() AND index_type = 'FULLTEXT'
        `);
        console.table(ftsIndexes);

        // 3. Inspect metadata structures in user_activity
        console.log('\n[User Activity Columns]');
        const [uaCols] = await pool.execute(`DESC user_activity`);
        console.table(uaCols);

        // 4. Check for existing jobs Full-Text Index
        console.log('\n[Jobs Table FTS]');
        const [jobsFts] = await pool.execute(`SHOW INDEX FROM jobs WHERE Index_type = 'FULLTEXT'`);
        console.table(jobsFts);

    } catch (e) {
        console.error(e);
    } finally {
        await closePool();
    }
}
main();
