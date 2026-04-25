-- ============================================================================
-- Seed: 002_seed_companies_and_jobs
-- Description: Seed companies and 18 sample jobs
-- Author: System
-- Date: 2024-01-20
-- ============================================================================

-- Insert sample companies
-- ============================================================================
INSERT INTO companies (id, name, slug, logo_url, description, website, industry, company_size, location, email, phone, created_by) VALUES
(1, 'TechViet Solutions', 'techviet-solutions', 'https://via.placeholder.com/150/0066CC/FFFFFF?text=TV', 'Leading software development company in Vietnam', 'https://techviet.com', 'Technology', '201-500', 'Hà Nội', 'hr@techviet.com', '0241234567', NULL),
(2, 'VinaTech Group', 'vinatech-group', 'https://via.placeholder.com/150/FF6600/FFFFFF?text=VT', 'Innovative technology solutions provider', 'https://vinatech.vn', 'Technology', '501-1000', 'Hồ Chí Minh', 'careers@vinatech.vn', '0281234567', NULL),
(3, 'FPT Software', 'fpt-software', 'https://via.placeholder.com/150/00AA00/FFFFFF?text=FPT', 'Global IT services and software company', 'https://fptsoftware.com', 'Technology', '1000+', 'Đà Nẵng', 'recruitment@fpt.com', '0236123456', NULL),
(4, 'Viettel Digital', 'viettel-digital', 'https://via.placeholder.com/150/CC0000/FFFFFF?text=VD', 'Digital transformation solutions', 'https://vietteldigital.vn', 'Telecommunications', '1000+', 'Hà Nội', 'jobs@viettel.com.vn', '0241111111', NULL),
(5, 'Tiki Corporation', 'tiki-corporation', 'https://via.placeholder.com/150/0099FF/FFFFFF?text=TK', 'Leading e-commerce platform in Vietnam', 'https://tiki.vn', 'E-commerce', '501-1000', 'Hồ Chí Minh', 'hr@tiki.vn', '0282222222', NULL),
(6, 'Grab Vietnam', 'grab-vietnam', 'https://via.placeholder.com/150/00B14F/FFFFFF?text=GB', 'Southeast Asia super app', 'https://grab.com/vn', 'Technology', '1000+', 'Hồ Chí Minh', 'careers@grab.com', '0283333333', NULL);

-- Insert 18 sample jobs
-- ============================================================================
INSERT INTO jobs (
  company_id, title, slug, description, requirements, benefits,
  salary_min, salary_max, salary_currency, salary_period, salary_negotiable,
  location, work_type, experience_min, experience_max, experience_level,
  job_type, positions_available, deadline, status, badge, views_count, applications_count, published_at
) VALUES

-- Job 1: Senior Frontend Developer
(1, 'Senior Frontend Developer (React/Next.js)', 'senior-frontend-developer-react-nextjs',
'We are looking for an experienced Senior Frontend Developer to join our dynamic team. You will be responsible for building high-quality, scalable web applications using modern technologies.',
'- 5+ years of experience in frontend development\n- Expert in React.js and Next.js\n- Strong knowledge of TypeScript\n- Experience with state management (Redux, Zustand)\n- Proficient in CSS frameworks (Tailwind CSS, Material-UI)\n- Experience with RESTful APIs and GraphQL',
'- Competitive salary up to 3000 USD\n- 13th month salary + performance bonus\n- Premium health insurance\n- Annual company trip\n- Modern office with free snacks\n- Flexible working hours',
2000.00, 3000.00, 'USD', 'month', false,
'Hà Nội', 'hybrid', 5, 8, 'senior',
'full-time', 2, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'published', 'hot', 245, 18, NOW()),

-- Job 2: Backend Developer (Node.js)
(1, 'Backend Developer (Node.js/TypeScript)', 'backend-developer-nodejs-typescript',
'Join our backend team to build robust and scalable APIs. We work with cutting-edge technologies and follow best practices.',
'- 3+ years of Node.js development\n- Strong TypeScript skills\n- Experience with Fastify or Express\n- Knowledge of MySQL/PostgreSQL\n- Understanding of microservices architecture\n- Experience with Docker and CI/CD',
'- Salary: 1500-2500 USD\n- Annual bonus\n- Health insurance for family\n- Learning budget for courses\n- Work from home 2 days/week',
1500.00, 2500.00, 'USD', 'month', false,
'Hà Nội', 'hybrid', 3, 6, 'middle',
'full-time', 3, DATE_ADD(CURDATE(), INTERVAL 45 DAY), 'published', 'new', 189, 12, NOW()),

-- Job 3: Full Stack Developer
(2, 'Full Stack Developer (MERN Stack)', 'full-stack-developer-mern-stack',
'We need a talented Full Stack Developer who can work on both frontend and backend. You will be involved in the entire development lifecycle.',
'- 4+ years of full stack development\n- Proficient in MongoDB, Express, React, Node.js\n- Experience with Next.js is a plus\n- Strong problem-solving skills\n- Good understanding of Agile methodology',
'- Attractive salary: 1800-2800 USD\n- Performance bonus\n- Premium healthcare\n- Annual team building\n- Latest MacBook Pro\n- Flexible schedule',
1800.00, 2800.00, 'USD', 'month', false,
'Hồ Chí Minh', 'onsite', 4, 7, 'senior',
'full-time', 2, DATE_ADD(CURDATE(), INTERVAL 60 DAY), 'published', 'hot', 312, 25, NOW()),

-- Job 4: DevOps Engineer
(2, 'DevOps Engineer (AWS/Docker/Kubernetes)', 'devops-engineer-aws-docker-kubernetes',
'Looking for a skilled DevOps Engineer to manage our cloud infrastructure and improve our deployment processes.',
'- 3+ years of DevOps experience\n- Strong knowledge of AWS services\n- Expert in Docker and Kubernetes\n- Experience with CI/CD pipelines (Jenkins, GitLab CI)\n- Infrastructure as Code (Terraform, CloudFormation)\n- Monitoring tools (Prometheus, Grafana)',
'- Competitive salary: 2000-3500 USD\n- Cloud certification support\n- Health insurance\n- Annual bonus\n- Remote work options\n- Professional development budget',
2000.00, 3500.00, 'USD', 'month', false,
'Hồ Chí Minh', 'remote', 3, 6, 'middle',
'full-time', 1, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'published', 'urgent', 156, 8, NOW()),

-- Job 5: Mobile Developer (React Native)
(3, 'Mobile Developer (React Native)', 'mobile-developer-react-native',
'Join our mobile team to build cross-platform applications for iOS and Android using React Native.',
'- 3+ years of React Native development\n- Published apps on App Store and Google Play\n- Strong JavaScript/TypeScript skills\n- Experience with native modules\n- Knowledge of mobile UI/UX best practices\n- Familiar with Redux or MobX',
'- Salary: 1600-2600 USD\n- 13th month salary\n- Health insurance\n- Annual company trip\n- Modern workspace\n- Flexible working hours',
1600.00, 2600.00, 'USD', 'month', false,
'Đà Nẵng', 'hybrid', 3, 6, 'middle',
'full-time', 2, DATE_ADD(CURDATE(), INTERVAL 45 DAY), 'published', 'new', 198, 15, NOW()),

-- Job 6: QA Engineer
(3, 'QA Engineer (Automation Testing)', 'qa-engineer-automation-testing',
'We are seeking a QA Engineer to ensure the quality of our software products through comprehensive testing.',
'- 2+ years of QA experience\n- Strong knowledge of automation testing\n- Experience with Selenium, Cypress, or Playwright\n- Understanding of API testing (Postman, REST Assured)\n- Knowledge of CI/CD integration\n- Good analytical skills',
'- Salary: 1000-1800 USD\n- Performance bonus\n- Health insurance\n- Training opportunities\n- Work-life balance\n- Career growth path',
1000.00, 1800.00, 'USD', 'month', false,
'Đà Nẵng', 'onsite', 2, 5, 'junior',
'full-time', 3, DATE_ADD(CURDATE(), INTERVAL 60 DAY), 'published', NULL, 134, 9, NOW()),

-- Job 7: UI/UX Designer
(4, 'UI/UX Designer (Web & Mobile)', 'ui-ux-designer-web-mobile',
'Looking for a creative UI/UX Designer to create beautiful and intuitive user interfaces for our digital products.',
'- 3+ years of UI/UX design experience\n- Proficient in Figma, Adobe XD, or Sketch\n- Strong portfolio showcasing web and mobile designs\n- Understanding of user-centered design principles\n- Experience with design systems\n- Good communication skills',
'- Competitive salary: 1200-2200 USD\n- Creative work environment\n- Health insurance\n- Annual bonus\n- Design tools subscription\n- Flexible schedule',
1200.00, 2200.00, 'USD', 'month', false,
'Hà Nội', 'hybrid', 3, 6, 'middle',
'full-time', 2, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'published', 'hot', 267, 21, NOW()),

-- Job 8: Data Engineer
(4, 'Data Engineer (Python/Spark)', 'data-engineer-python-spark',
'Join our data team to build and maintain data pipelines and infrastructure for analytics and machine learning.',
'- 3+ years of data engineering experience\n- Strong Python programming skills\n- Experience with Apache Spark\n- Knowledge of SQL and NoSQL databases\n- Familiar with data warehousing concepts\n- Experience with cloud platforms (AWS, GCP)',
'- Salary: 1800-3000 USD\n- Annual bonus\n- Health insurance\n- Learning budget\n- Remote work options\n- Modern equipment',
1800.00, 3000.00, 'USD', 'month', false,
'Hà Nội', 'remote', 3, 7, 'middle',
'full-time', 2, DATE_ADD(CURDATE(), INTERVAL 45 DAY), 'published', 'urgent', 178, 11, NOW()),

-- Job 9: Product Manager
(5, 'Product Manager (E-commerce)', 'product-manager-ecommerce',
'We are looking for an experienced Product Manager to lead our e-commerce product development.',
'- 4+ years of product management experience\n- Strong understanding of e-commerce\n- Experience with Agile/Scrum methodology\n- Excellent analytical and problem-solving skills\n- Good communication and leadership skills\n- Data-driven decision making',
'- Attractive salary: 2000-3500 USD\n- Performance bonus\n- Stock options\n- Premium health insurance\n- Annual company trip\n- Career advancement opportunities',
2000.00, 3500.00, 'USD', 'month', false,
'Hồ Chí Minh', 'onsite', 4, 8, 'senior',
'full-time', 1, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'published', 'hot', 289, 19, NOW()),

-- Job 10: Business Analyst
(5, 'Business Analyst (IT)', 'business-analyst-it',
'Join our team as a Business Analyst to bridge the gap between business needs and technical solutions.',
'- 2+ years of business analysis experience\n- Strong analytical and problem-solving skills\n- Experience with requirement gathering\n- Knowledge of UML and BPMN\n- Familiar with Agile methodology\n- Good communication skills',
'- Salary: 1200-2000 USD\n- 13th month salary\n- Health insurance\n- Training opportunities\n- Work-life balance\n- Career development',
1200.00, 2000.00, 'USD', 'month', false,
'Hồ Chí Minh', 'hybrid', 2, 5, 'junior',
'full-time', 2, DATE_ADD(CURDATE(), INTERVAL 60 DAY), 'published', 'new', 145, 10, NOW()),

-- Job 11: Machine Learning Engineer
(6, 'Machine Learning Engineer', 'machine-learning-engineer',
'We are seeking a talented ML Engineer to develop and deploy machine learning models for our products.',
'- 3+ years of ML engineering experience\n- Strong Python programming skills\n- Experience with TensorFlow or PyTorch\n- Knowledge of ML algorithms and techniques\n- Experience with model deployment\n- Understanding of MLOps practices',
'- Competitive salary: 2500-4000 USD\n- Annual bonus\n- Health insurance\n- Conference attendance\n- Research time\n- Latest hardware',
2500.00, 4000.00, 'USD', 'month', false,
'Hồ Chí Minh', 'hybrid', 3, 7, 'senior',
'full-time', 1, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'published', 'hot', 321, 16, NOW()),

-- Job 12: Security Engineer
(6, 'Security Engineer (Application Security)', 'security-engineer-application-security',
'Looking for a Security Engineer to ensure the security of our applications and infrastructure.',
'- 3+ years of security engineering experience\n- Strong knowledge of application security\n- Experience with penetration testing\n- Familiar with OWASP Top 10\n- Knowledge of security tools (Burp Suite, Nmap)\n- Understanding of secure coding practices',
'- Salary: 2000-3500 USD\n- Security certifications support\n- Health insurance\n- Annual bonus\n- Remote work options\n- Professional development',
2000.00, 3500.00, 'USD', 'month', false,
'Hồ Chí Minh', 'remote', 3, 6, 'middle',
'full-time', 1, DATE_ADD(CURDATE(), INTERVAL 45 DAY), 'published', 'urgent', 167, 7, NOW()),

-- Job 13: Junior Frontend Developer
(1, 'Junior Frontend Developer (React)', 'junior-frontend-developer-react',
'Great opportunity for junior developers to grow their skills in a supportive environment.',
'- 1-2 years of frontend development experience\n- Basic knowledge of React.js\n- Understanding of HTML, CSS, JavaScript\n- Familiar with Git\n- Eager to learn and improve\n- Good teamwork skills',
'- Salary: 800-1200 USD\n- Mentorship program\n- Health insurance\n- Training opportunities\n- Career growth path\n- Friendly team',
800.00, 1200.00, 'USD', 'month', false,
'Hà Nội', 'onsite', 1, 2, 'junior',
'full-time', 3, DATE_ADD(CURDATE(), INTERVAL 60 DAY), 'published', 'new', 223, 28, NOW()),

-- Job 14: Fresher Java Developer
(2, 'Fresher Java Developer', 'fresher-java-developer',
'Excellent opportunity for fresh graduates to start their career in Java development.',
'- Fresh graduate or final year student\n- Basic knowledge of Java\n- Understanding of OOP principles\n- Familiar with Spring Framework is a plus\n- Good learning attitude\n- Passion for programming',
'- Salary: 600-1000 USD\n- Training program\n- Health insurance\n- Career development\n- Mentorship\n- Modern workspace',
600.00, 1000.00, 'USD', 'month', false,
'Hồ Chí Minh', 'onsite', 0, 1, 'fresher',
'full-time', 5, DATE_ADD(CURDATE(), INTERVAL 45 DAY), 'published', 'new', 412, 45, NOW()),

-- Job 15: Part-time Content Writer
(3, 'Part-time Content Writer (Tech)', 'part-time-content-writer-tech',
'Looking for a part-time content writer to create technical content for our blog and documentation.',
'- 1+ years of content writing experience\n- Good English writing skills\n- Understanding of technology topics\n- SEO knowledge is a plus\n- Ability to work independently\n- Portfolio required',
'- Salary: 500-800 USD (part-time)\n- Flexible schedule\n- Remote work\n- Byline credit\n- Portfolio building\n- Networking opportunities',
500.00, 800.00, 'USD', 'month', false,
'Remote', 'remote', 1, 3, 'junior',
'part-time', 2, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'published', NULL, 98, 12, NOW()),

-- Job 16: Intern Software Developer
(4, 'Intern Software Developer (Summer 2024)', 'intern-software-developer-summer-2024',
'Summer internship program for students interested in software development.',
'- Currently enrolled in Computer Science or related field\n- Basic programming knowledge (any language)\n- Eager to learn\n- Good communication skills\n- Available for 3 months\n- Team player',
'- Internship allowance: 300-500 USD\n- Real project experience\n- Mentorship\n- Certificate upon completion\n- Potential full-time offer\n- Learning opportunities',
300.00, 500.00, 'USD', 'month', false,
'Hà Nội', 'onsite', 0, 0, 'fresher',
'internship', 10, DATE_ADD(CURDATE(), INTERVAL 20 DAY), 'published', 'urgent', 567, 89, NOW()),

-- Job 17: Contract Frontend Developer
(5, 'Contract Frontend Developer (6 months)', 'contract-frontend-developer-6-months',
'6-month contract position for an experienced frontend developer to work on a specific project.',
'- 3+ years of frontend development\n- Strong React.js skills\n- Experience with TypeScript\n- Available for 6-month contract\n- Self-motivated\n- Good communication skills',
'- Contract rate: 2000-3000 USD/month\n- Flexible working hours\n- Remote work\n- Potential extension\n- Interesting project\n- Professional team',
2000.00, 3000.00, 'USD', 'month', true,
'Remote', 'remote', 3, 6, 'middle',
'contract', 1, DATE_ADD(CURDATE(), INTERVAL 15 DAY), 'published', 'urgent', 134, 11, NOW()),

-- Job 18: Senior System Architect
(6, 'Senior System Architect', 'senior-system-architect',
'We are looking for an experienced System Architect to design and oversee our technical architecture.',
'- 7+ years of software development experience\n- 3+ years in architecture role\n- Strong knowledge of system design patterns\n- Experience with microservices architecture\n- Cloud architecture expertise (AWS/GCP/Azure)\n- Excellent leadership and communication skills',
'- Attractive salary: 3500-5000 USD\n- Leadership role\n- Stock options\n- Premium health insurance\n- Conference attendance\n- Technical decision making authority',
3500.00, 5000.00, 'USD', 'month', true,
'Hồ Chí Minh', 'hybrid', 7, 15, 'senior',
'full-time', 1, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'published', 'hot', 198, 9, NOW());

-- ============================================================================
-- Verification Query
-- ============================================================================
-- SELECT COUNT(*) as total_jobs FROM jobs WHERE deleted_at IS NULL;
-- SELECT company_id, COUNT(*) as jobs_count FROM jobs WHERE deleted_at IS NULL GROUP BY company_id;
