import autocannon from 'autocannon';

async function runBenchmark() {
  console.log('Starting benchmark on API endpoints...');
  
  const instance = autocannon({
    url: 'http://localhost:4000/api/v1/jobs/published',
    connections: 10, // default
    pipelining: 1, // default
    duration: 10, // 10 seconds
  });

  autocannon.track(instance, { renderProgressBar: true });

  instance.on('done', (result) => {
    console.log('\n--- Benchmark Result ---');
    console.log(`Requests/sec: ${result.requests.average}`);
    console.log(`Latency (ms): ${result.latency.p99} (p99)`);
    console.log(`Total Requests: ${result.requests.total}`);
    console.log(`Total Errors: ${result.errors}`);
  });
}

runBenchmark().catch(console.error);
