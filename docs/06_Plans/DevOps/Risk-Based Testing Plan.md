# Risk-Based Testing Plan

#backend #testing #quality #risk-assessment #test-strategy

> **Priority:** 🟢 MEDIUM - Risk-based testing để optimize test effort và coverage

## Related Documents
- [[Backend Development Guide]] - Main workflow
- [[Fastify Development Plan]] - Overall backend roadmap
- [[API Security Testing Plan]] - Security testing
- [[Node.js Best Practices Plan]] - Testing best practices

---

## 📊 Current Status

### What We Have ✅
- **GOOD** - Vitest test framework
- Unit tests (226 tests)
- Integration tests
- Property-based testing (fast-check)
- 100% test pass rate
- Chưa có risk-based approach

### What We Need 🎯
- Risk assessment framework
- Test prioritization strategy
- Coverage optimization
- Risk-based test selection
- Impact analysis
- Test effectiveness metrics

---

## 🎯 Implementation Phases

### Phase 1: Risk Assessment Framework (Week 1)

**Goal:** Establish framework for assessing and tracking risk

#### Task 1.1: Define Risk Factors
```typescript
// src/testing/risk-assessment.ts
export interface RiskFactor {
  name: string;
  weight: number; // 1-5
  description: string;
}

export const riskFactors: RiskFactor[] = [
  {
    name: 'complexity',
    weight: 5,
    description: 'Code complexity (cyclomatic complexity, nesting depth)'
  },
  {
    name: 'changeFrequency',
    weight: 4,
    description: 'How often the code changes'
  },
  {
    name: 'businessCriticality',
    weight: 5,
    description: 'Impact on business operations'
  },
  {
    name: 'userImpact',
    weight: 4,
    description: 'Number of users affected'
  },
  {
    name: 'securitySensitivity',
    weight: 5,
    description: 'Security implications'
  },
  {
    name: 'technicalDebt',
    weight: 3,
    description: 'Amount of technical debt'
  },
  {
    name: 'testCoverage',
    weight: 3,
    description: 'Current test coverage (inverse - low coverage = high risk)'
  },
  {
    name: 'bugHistory',
    weight: 4,
    description: 'Historical bug count'
  }
];

export interface RiskScore {
  component: string;
  factors: Record<string, number>;
  totalScore: number;
  riskLevel: 'critical' | 'high' | 'medium' | 'low';
}

export function calculateRiskScore(
  component: string,
  factorScores: Record<string, number>
): RiskScore {
  let totalScore = 0;
  let maxScore = 0;

  for (const factor of riskFactors) {
    const score = factorScores[factor.name] || 0;
    totalScore += score * factor.weight;
    maxScore += 5 * factor.weight;
  }

  // Normalize to 0-100
  const normalizedScore = (totalScore / maxScore) * 100;

  // Determine risk level
  let riskLevel: RiskScore['riskLevel'];
  if (normalizedScore >= 75) riskLevel = 'critical';
  else if (normalizedScore >= 50) riskLevel = 'high';
  else if (normalizedScore >= 25) riskLevel = 'medium';
  else riskLevel = 'low';

  return {
    component,
    factors: factorScores,
    totalScore: normalizedScore,
    riskLevel
  };
}
```

**Acceptance Criteria:**
- [ ] Risk factors defined
- [ ] Risk calculation formula
- [ ] Risk levels categorized
- [ ] Scoring system documented

#### Task 1.2: Component Risk Assessment
```typescript
// src/testing/component-risk.ts
export interface ComponentRisk {
  path: string;
  type: 'route' | 'service' | 'middleware' | 'util';
  riskScore: RiskScore;
  testPriority: 'critical' | 'high' | 'medium' | 'low';
  recommendedTestTypes: string[];
}

export const componentRisks: ComponentRisk[] = [
  // Authentication - CRITICAL
  {
    path: 'src/routes/auth',
    type: 'route',
    riskScore: calculateRiskScore('auth', {
      complexity: 4,
      changeFrequency: 3,
      businessCriticality: 5,
      userImpact: 5,
      securitySensitivity: 5,
      technicalDebt: 2,
      testCoverage: 4,
      bugHistory: 2
    }),
    testPriority: 'critical',
    recommendedTestTypes: [
      'unit',
      'integration',
      'security',
      'property-based',
      'e2e'
    ]
  },

  // Orders - HIGH
  {
    path: 'src/routes/orders',
    type: 'route',
    riskScore: calculateRiskScore('orders', {
      complexity: 4,
      changeFrequency: 4,
      businessCriticality: 5,
      userImpact: 4,
      securitySensitivity: 3,
      technicalDebt: 2,
      testCoverage: 4,
      bugHistory: 3
    }),
    testPriority: 'high',
    recommendedTestTypes: [
      'unit',
      'integration',
      'property-based',
      'e2e'
    ]
  },

  // Products - MEDIUM
  {
    path: 'src/routes/products',
    type: 'route',
    riskScore: calculateRiskScore('products', {
      complexity: 3,
      changeFrequency: 3,
      businessCriticality: 3,
      userImpact: 4,
      securitySensitivity: 2,
      technicalDebt: 2,
      testCoverage: 4,
      bugHistory: 1
    }),
    testPriority: 'medium',
    recommendedTestTypes: [
      'unit',
      'integration'
    ]
  },

  // Health checks - LOW
  {
    path: 'src/routes/health',
    type: 'route',
    riskScore: calculateRiskScore('health', {
      complexity: 1,
      changeFrequency: 1,
      businessCriticality: 2,
      userImpact: 1,
      securitySensitivity: 1,
      technicalDebt: 1,
      testCoverage: 5,
      bugHistory: 0
    }),
    testPriority: 'low',
    recommendedTestTypes: [
      'smoke'
    ]
  }
];

export function getComponentRisk(path: string): ComponentRisk | undefined {
  return componentRisks.find(c => path.includes(c.path));
}

export function getHighRiskComponents(): ComponentRisk[] {
  return componentRisks.filter(c => 
    c.testPriority === 'critical' || c.testPriority === 'high'
  );
}
```

**Acceptance Criteria:**
- [ ] Components assessed
- [ ] Risk scores calculated
- [ ] Test priorities assigned
- [ ] Test types recommended

#### Task 1.3: Risk Tracking
```typescript
// src/testing/risk-tracker.ts
export interface RiskEvent {
  timestamp: Date;
  component: string;
  eventType: 'bug' | 'change' | 'incident' | 'test-failure';
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
}

export class RiskTracker {
  private events: RiskEvent[] = [];

  recordEvent(event: Omit<RiskEvent, 'timestamp'>): void {
    this.events.push({
      ...event,
      timestamp: new Date()
    });

    // Update component risk score
    this.updateComponentRisk(event.component);
  }

  private updateComponentRisk(component: string): void {
    const recentEvents = this.events.filter(e =>
      e.component === component &&
      e.timestamp > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
    );

    const bugCount = recentEvents.filter(e => e.eventType === 'bug').length;
    const changeCount = recentEvents.filter(e => e.eventType === 'change').length;

    // Recalculate risk score
    const componentRisk = getComponentRisk(component);
    if (componentRisk) {
      componentRisk.riskScore = calculateRiskScore(component, {
        ...componentRisk.riskScore.factors,
        bugHistory: Math.min(5, bugCount),
        changeFrequency: Math.min(5, Math.floor(changeCount / 5))
      });

      logger.info('Component risk updated', {
        component,
        newScore: componentRisk.riskScore.totalScore,
        riskLevel: componentRisk.riskScore.riskLevel
      });
    }
  }

  getComponentHistory(component: string): RiskEvent[] {
    return this.events.filter(e => e.component === component);
  }

  getHighRiskEvents(): RiskEvent[] {
    return this.events.filter(e =>
      e.severity === 'critical' || e.severity === 'high'
    );
  }
}

export const riskTracker = new RiskTracker();
```

**Acceptance Criteria:**
- [ ] Risk events tracked
- [ ] Risk scores updated dynamically
- [ ] Event history maintained
- [ ] High-risk events identified

---

### Phase 2: Test Prioritization (Week 2)

**Goal:** Prioritize tests based on risk assessment

#### Task 2.1: Test Allocation Strategy
```typescript
// src/testing/test-allocation.ts
export interface TestAllocation {
  riskLevel: 'critical' | 'high' | 'medium' | 'low';
  effortPercentage: number;
  testTypes: string[];
  coverageTarget: number;
}

export const testAllocationStrategy: TestAllocation[] = [
  {
    riskLevel: 'critical',
    effortPercentage: 60,
    testTypes: [
      'unit',
      'integration',
      'e2e',
      'security',
      'property-based',
      'performance'
    ],
    coverageTarget: 95
  },
  {
    riskLevel: 'high',
    effortPercentage: 25,
    testTypes: [
      'unit',
      'integration',
      'e2e',
      'property-based'
    ],
    coverageTarget: 85
  },
  {
    riskLevel: 'medium',
    effortPercentage: 10,
    testTypes: [
      'unit',
      'integration'
    ],
    coverageTarget: 70
  },
  {
    riskLevel: 'low',
    effortPercentage: 5,
    testTypes: [
      'smoke'
    ],
    coverageTarget: 50
  }
];

export function getTestAllocation(riskLevel: string): TestAllocation | undefined {
  return testAllocationStrategy.find(a => a.riskLevel === riskLevel);
}

export function generateTestPlan(): {
  component: string;
  riskLevel: string;
  testTypes: string[];
  coverageTarget: number;
  estimatedEffort: number;
}[] {
  const totalEffort = 100; // 100 hours per sprint
  const plan = [];

  for (const component of componentRisks) {
    const allocation = getTestAllocation(component.testPriority);
    if (!allocation) continue;

    const estimatedEffort = (totalEffort * allocation.effortPercentage) / 100;

    plan.push({
      component: component.path,
      riskLevel: component.testPriority,
      testTypes: allocation.testTypes,
      coverageTarget: allocation.coverageTarget,
      estimatedEffort
    });
  }

  return plan;
}
```

**Acceptance Criteria:**
- [ ] Test allocation defined
- [ ] Effort percentages assigned
- [ ] Coverage targets set
- [ ] Test plan generator

#### Task 2.2: Test Selection
```typescript
// src/testing/test-selector.ts
export class TestSelector {
  selectTestsForChange(changedFiles: string[]): {
    tests: string[];
    reason: string;
  }[] {
    const selectedTests: { tests: string[]; reason: string }[] = [];

    for (const file of changedFiles) {
      const componentRisk = getComponentRisk(file);

      if (!componentRisk) {
        // Unknown component - run basic tests
        selectedTests.push({
          tests: [`tests/**/${file.replace('src/', '').replace('.ts', '.test.ts')}`],
          reason: 'Direct test for changed file'
        });
        continue;
      }

      // Select tests based on risk level
      switch (componentRisk.testPriority) {
        case 'critical':
          selectedTests.push({
            tests: [
              `tests/unit/**/${file.replace('src/', '').replace('.ts', '.test.ts')}`,
              `tests/integration/**/${componentRisk.path.replace('src/', '')}/**/*.test.ts`,
              `tests/e2e/**/${componentRisk.path.replace('src/', '')}/**/*.test.ts`,
              `tests/security/**/${componentRisk.path.replace('src/', '')}/**/*.test.ts`
            ],
            reason: 'Critical component - comprehensive testing'
          });
          break;

        case 'high':
          selectedTests.push({
            tests: [
              `tests/unit/**/${file.replace('src/', '').replace('.ts', '.test.ts')}`,
              `tests/integration/**/${componentRisk.path.replace('src/', '')}/**/*.test.ts`
            ],
            reason: 'High-risk component - thorough testing'
          });
          break;

        case 'medium':
          selectedTests.push({
            tests: [
              `tests/unit/**/${file.replace('src/', '').replace('.ts', '.test.ts')}`
            ],
            reason: 'Medium-risk component - unit testing'
          });
          break;

        case 'low':
          selectedTests.push({
            tests: [
              `tests/smoke/**/*.test.ts`
            ],
            reason: 'Low-risk component - smoke testing'
          });
          break;
      }
    }

    return selectedTests;
  }

  selectTestsForPR(prFiles: string[]): string[] {
    const testSelection = this.selectTestsForChange(prFiles);
    const allTests = new Set<string>();

    for (const selection of testSelection) {
      for (const test of selection.tests) {
        allTests.add(test);
      }
    }

    return Array.from(allTests);
  }
}

export const testSelector = new TestSelector();
```

**Acceptance Criteria:**
- [ ] Test selection logic
- [ ] Risk-based selection
- [ ] Change-based selection
- [ ] PR test selection

---

### Phase 3: Coverage Optimization (Week 3)

#### Task 3.1: Coverage Analysis
```typescript
// src/testing/coverage-analyzer.ts
export interface CoverageReport {
  component: string;
  lines: number;
  linesCovered: number;
  branches: number;
  branchesCovered: number;
  functions: number;
  functionsCovered: number;
  coveragePercentage: number;
  riskLevel: string;
  targetCoverage: number;
  gap: number;
}

export class CoverageAnalyzer {
  async analyzeCoverage(): Promise<CoverageReport[]> {
    // Read coverage report from Vitest
    const coverageData = await this.readCoverageReport();
    const reports: CoverageReport[] = [];

    for (const component of componentRisks) {
      const componentCoverage = coverageData[component.path];
      if (!componentCoverage) continue;

      const allocation = getTestAllocation(component.testPriority);
      const targetCoverage = allocation?.coverageTarget || 70;

      const report: CoverageReport = {
        component: component.path,
        lines: componentCoverage.lines.total,
        linesCovered: componentCoverage.lines.covered,
        branches: componentCoverage.branches.total,
        branchesCovered: componentCoverage.branches.covered,
        functions: componentCoverage.functions.total,
        functionsCovered: componentCoverage.functions.covered,
        coveragePercentage: componentCoverage.lines.pct,
        riskLevel: component.testPriority,
        targetCoverage,
        gap: targetCoverage - componentCoverage.lines.pct
      };

      reports.push(report);
    }

    return reports;
  }

  async identifyGaps(): Promise<CoverageReport[]> {
    const reports = await this.analyzeCoverage();
    return reports.filter(r => r.gap > 0);
  }

  async prioritizeGaps(): Promise<CoverageReport[]> {
    const gaps = await this.identifyGaps();
    
    // Sort by risk level and gap size
    return gaps.sort((a, b) => {
      const riskOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      const aRisk = riskOrder[a.riskLevel as keyof typeof riskOrder];
      const bRisk = riskOrder[b.riskLevel as keyof typeof riskOrder];

      if (aRisk !== bRisk) return bRisk - aRisk;
      return b.gap - a.gap;
    });
  }

  private async readCoverageReport(): Promise<any> {
    // Read coverage/coverage-summary.json
    // This is generated by Vitest
    return {};
  }
}

export const coverageAnalyzer = new CoverageAnalyzer();
```

**Acceptance Criteria:**
- [ ] Coverage analysis
- [ ] Gap identification
- [ ] Gap prioritization
- [ ] Target tracking

#### Task 3.2: Coverage Dashboard
```typescript
// src/routes/admin/coverage.routes.ts
export async function coverageRoutes(app: FastifyInstance) {
  app.get('/admin/coverage/report', async (req, reply) => {
    const reports = await coverageAnalyzer.analyzeCoverage();
    return reply.send(reports);
  });

  app.get('/admin/coverage/gaps', async (req, reply) => {
    const gaps = await coverageAnalyzer.prioritizeGaps();
    return reply.send(gaps);
  });

  app.get('/admin/coverage/summary', async (req, reply) => {
    const reports = await coverageAnalyzer.analyzeCoverage();

    const summary = {
      overall: {
        components: reports.length,
        averageCoverage: reports.reduce((sum, r) => sum + r.coveragePercentage, 0) / reports.length,
        targetsMet: reports.filter(r => r.gap <= 0).length,
        targetsNotMet: reports.filter(r => r.gap > 0).length
      },
      byRiskLevel: {
        critical: reports.filter(r => r.riskLevel === 'critical'),
        high: reports.filter(r => r.riskLevel === 'high'),
        medium: reports.filter(r => r.riskLevel === 'medium'),
        low: reports.filter(r => r.riskLevel === 'low')
      }
    };

    return reply.send(summary);
  });
}
```

**Acceptance Criteria:**
- [ ] Coverage dashboard
- [ ] Gap visualization
- [ ] Summary statistics
- [ ] Risk-based breakdown

---

### Phase 4: Test Effectiveness (Week 4)

#### Task 4.1: Test Metrics
```typescript
// src/testing/test-metrics.ts
export interface TestMetrics {
  totalTests: number;
  passedTests: number;
  failedTests: number;
  skippedTests: number;
  duration: number;
  coverage: number;
  mutationScore?: number;
}

export class TestMetricsCollector {
  async collectMetrics(): Promise<TestMetrics> {
    // Run tests and collect metrics
    const testResults = await this.runTests();
    const coverage = await this.getCoverage();

    return {
      totalTests: testResults.total,
      passedTests: testResults.passed,
      failedTests: testResults.failed,
      skippedTests: testResults.skipped,
      duration: testResults.duration,
      coverage: coverage.overall
    };
  }

  async trackTrends(): Promise<{
    date: Date;
    metrics: TestMetrics;
  }[]> {
    // Track metrics over time
    return [];
  }

  private async runTests(): Promise<any> {
    // Run Vitest
    return {};
  }

  private async getCoverage(): Promise<any> {
    // Get coverage from Vitest
    return {};
  }
}

export const metricsCollector = new TestMetricsCollector();
```

**Acceptance Criteria:**
- [ ] Test metrics collected
- [ ] Trends tracked
- [ ] Effectiveness measured
- [ ] Reporting automated

---

## 📋 Deliverables

### Files to Create
1. `src/testing/risk-assessment.ts` - Risk assessment framework
2. `src/testing/component-risk.ts` - Component risk scores
3. `src/testing/risk-tracker.ts` - Risk event tracking
4. `src/testing/test-allocation.ts` - Test allocation strategy
5. `src/testing/test-selector.ts` - Test selection logic
6. `src/testing/coverage-analyzer.ts` - Coverage analysis
7. `src/routes/admin/coverage.routes.ts` - Coverage dashboard
8. `docs/risk-based-testing-guide.md` - Testing guide

### Documentation Updates
- [ ] Update [[Backend Development Guide]] with risk-based testing
- [ ] Create risk assessment guide
- [ ] Document test prioritization
- [ ] Add coverage optimization guide

---

## 🎯 Success Criteria

### Phase 1 Success
- [x] Risk framework established
- [x] Components assessed
- [x] Risk tracking active
- [x] Scores calculated

### Phase 2 Success
- [x] Test allocation defined
- [x] Test selection working
- [x] Prioritization automated
- [x] Test plans generated

### Phase 3 Success
- [x] Coverage analyzed
- [x] Gaps identified
- [x] Dashboard operational
- [x] Targets tracked

### Phase 4 Success
- [x] Metrics collected
- [x] Trends tracked
- [x] Effectiveness measured
- [x] Continuous improvement

---

## 🔧 Technical Requirements

### Risk Levels
```
Critical: 75-100 points (60% effort, 95% coverage)
High:     50-74 points  (25% effort, 85% coverage)
Medium:   25-49 points  (10% effort, 70% coverage)
Low:      0-24 points   (5% effort, 50% coverage)
```

### Test Types by Risk
```
Critical: Unit, Integration, E2E, Security, Property-based, Performance
High:     Unit, Integration, E2E, Property-based
Medium:   Unit, Integration
Low:      Smoke tests
```

---

## 🚀 Quick Start Commands

### Risk Assessment
```bash
# Assess component risk
npm run test:assess-risk

# View risk report
npm run test:risk-report

# Update risk scores
npm run test:update-risk
```

### Test Selection
```bash
# Select tests for changed files
npm run test:select -- --files src/routes/auth.ts

# Run risk-based tests
npm run test:risk-based

# Run critical tests only
npm run test:critical
```

---

## 📊 Metrics & Monitoring

### Target Metrics
- Critical component coverage: > 95%
- High component coverage: > 85%
- Test effectiveness: > 90%
- Risk-based test selection: 100%

### Alerts
```yaml
- alert: LowCriticalCoverage
  expr: coverage{risk_level="critical"} < 0.95
  for: 1h
  annotations:
    summary: "Critical component coverage below 95%"

- alert: HighRiskComponent
  expr: risk_score > 75
  for: 1h
  annotations:
    summary: "New high-risk component detected"
```

---

## 🔗 Related Skills
- `.agents/skills/backend/5_testing/qe-risk-based-testing/SKILL.md`
- Risk assessment
- Test prioritization
- Coverage optimization
- Test effectiveness

---

*Tags: #backend #testing #quality #risk-assessment #test-strategy*  
*Priority: 🟢 MEDIUM*  
*Estimated Time: 4 weeks*  
*Last updated: 2026-04-22*
