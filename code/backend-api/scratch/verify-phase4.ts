import { getWriter, getReader } from '../src/config/database.js';
import { closePool } from '../src/config/database.js';

async function verifyRW() {
    console.log('--- Phase 4: Read-Write Splitting Verification ---');
    
    const writer = getWriter();
    const reader = getReader();

    console.log('Writer Pool initialized:', !!writer);
    console.log('Reader Pool initialized:', !!reader);

    // Verify they work
    const [rows] = await reader.execute('SELECT 1 as result');
    console.log('Read query via Reader Pool successful:', (rows as any)[0].result === 1);

    const [insertResult] = await writer.execute('SELECT 2 as result');
    console.log('Query via Writer Pool successful:', (insertResult as any)[0].result === 2);

    if (writer === reader) {
        console.log('\nNote: Currently using single pool for both (standard for local dev).');
        console.log('Logic is ready for production replicas by adding to readPools array.');
    }

    await closePool();
}

verifyRW().catch(console.error);
