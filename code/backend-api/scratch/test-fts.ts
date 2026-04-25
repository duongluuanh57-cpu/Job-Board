import { searchRepository } from '../src/repositories/search.repository.js';
import { closePool } from '../src/config/database.js';

async function main() {
    try {
        console.log('--- Testing Advanced Search ---');
        
        // 1. Natural Language Search
        console.log('\n[Natural Language: "NodeJS Developer in Hanoi"]');
        const results1 = await searchRepository.searchJobs('NodeJS Developer Hanoi');
        console.table(results1.map(r => ({ title: r.title, location: r.location, score: r.relevance_score })));

        // 2. Boolean Mode Search
        console.log('\n[Boolean Mode: "+NodeJS -Junior"]');
        const results2 = await searchRepository.searchJobs('+NodeJS -Junior');
        console.table(results2.map(r => ({ title: r.title, location: r.location, score: r.relevance_score })));

        // 3. Location Filter
        console.log('\n[Location Filter: "Ho Chi Minh"]');
        const results3 = await searchRepository.searchJobs('', { location: 'Ho Chi Minh' });
        console.table(results3.map(r => ({ title: r.title, location: r.location, score: r.relevance_score })));

    } catch (e) {
        console.error(e);
    } finally {
        await closePool();
    }
}
main();
