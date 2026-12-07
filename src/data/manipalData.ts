export type DegreeCategory = 'Masters' | 'Bachelors' | 'Certifications';
export type UniversityId = 'MAHE' | 'MUJ' | 'SMU';

export interface CourseItem {
  id: string;
  shortTag: string;
  title: string;
  category: DegreeCategory;
  universityId: UniversityId;
  universityName: string;
  highlightNote: string;
  duration: string;
  feeInr: string;
  emiFrom: string;
  rating: string;
  primaryBadge?: string;
  secondaryBadge?: string;
  partnerBadge?: string;
  image: string;
  eligibility: string;
  accreditation: string;
  overview: string;
  specializations: string[];
  semesters: {
    term: string;
    subjects: string[];
  }[];
  careerOutcomes: string[];
}

export interface SpecializationItem {
  id: string;
  title: string;
  degreeType: 'MBA' | 'MCA';
  iconName: 'finance' | 'hrm' | 'analytics' | 'operations' | 'marketing' | 'aiml' | 'cyber' | 'healthcare' | 'cloud' | 'supply' | 'fintech' | 'intl';
  linkedCourseId: string;
  summary: string;
  roles: string[];
}

export interface UniversityItem {
  id: UniversityId;
  name: string;
  location: string;
  credential: string;
  rankNote: string;
  description: string;
  cardBg: string;
  image: string;
  courseCount: number;
}

export interface ImmersionMoment {
  id: string;
  title: string;
  city: string;
  date: string;
  caption: string;
  image: string;
  isVideoHighlight?: boolean;
}

export interface CourseHighlightPreview {
  id: string;
  courseTitle: string;
  topic: string;
  faculty: string;
  role: string;
  duration: string;
  keyTakeaways: string[];
  slides: {
    heading: string;
    bullets: string[];
  }[];
}

export interface BlogArticle {
  id: string;
  category: string;
  date: string;
  readTime: string;
  title: string;
  excerpt: string;
  author: string;
  image: string;
  paragraphs: string[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const IMAGES = {
  heroPortrait: '/src/assets/images/hero_student_cutout.webp',
  mbaPresentation: '/src/assets/images/course_mba_presentation_1795718034240.jpg',
  mcaCoding: '/src/assets/images/course_mca_coding_1795718034139.jpg',
  bbaCollaboration: '/src/assets/images/course_bba_collaboration_1795718034148.jpg',
  campusMuj: '/src/assets/images/campus_jaipur_dome_1795718037800.jpg',
  campusMahe: '/src/assets/images/campus_manipal_modern_1795718035391.jpg',
  campusSmu: '/src/assets/images/campus_sikkim_hills_1795718035434.jpg',
  courseFinderBanner: '/src/assets/images/banner_course_finder_1795718037022.jpg',
  placementMale: '/src/assets/images/placement_graduate_male_1795718038293.jpg',
  courseHighlightTablet: '/src/assets/images/course_highlight_tablet_1795718037070.jpg',
  blogPrompt: '/src/assets/images/blog_prompt_engineering_1795718036827.jpg',
  counsellorPortrait: '/src/assets/images/counsellor_online_manipal_1795792772232.jpg',
};

export const QUICK_DEGREE_STRIP = [
  { id: 'ma-smu', label: 'Online MA', category: 'Masters' as DegreeCategory, image: IMAGES.blogPrompt },
  { id: 'msc-mahe', label: 'Online MSc', category: 'Masters' as DegreeCategory, image: IMAGES.mcaCoding },
  { id: 'mcom-smu', label: 'Online MCom', category: 'Masters' as DegreeCategory, image: IMAGES.bbaCollaboration },
  { id: 'mba-mahe', label: 'Online MBA', category: 'Masters' as DegreeCategory, image: IMAGES.mbaPresentation },
  { id: 'mca-muj', label: 'Online MCA', category: 'Masters' as DegreeCategory, image: IMAGES.courseHighlightTablet },
  { id: 'bba-muj', label: 'Online BBA', category: 'Bachelors' as DegreeCategory, image: IMAGES.courseFinderBanner },
  { id: 'bca-muj', label: 'Online BCA', category: 'Bachelors' as DegreeCategory, image: IMAGES.mcaCoding },
  { id: 'bcom-smu', label: 'Online BCom', category: 'Bachelors' as DegreeCategory, image: IMAGES.mbaPresentation },
  { id: 'ba-smu', label: 'Online BA', category: 'Bachelors' as DegreeCategory, image: IMAGES.blogPrompt },
];

export const UNIVERSITIES: UniversityItem[] = [
  {
    id: 'MUJ',
    name: 'Manipal University Jaipur',
    location: 'Jaipur, Rajasthan',
    credential: 'NAAC A+ Accredited',
    rankNote: 'UGC-Entitled & AICTE Approved',
    description:
      'Known for industry-aligned online MBA, MCA, MCom, MA, MSc, BBA, BCA, and BCom degrees with flexible dual specializations and 10,000+ Coursera courses included.',
    cardBg: 'bg-[#E9DEFF]',
    image: IMAGES.campusMuj,
    courseCount: 10,
  },
  {
    id: 'MAHE',
    name: 'Manipal Academy of Higher Education',
    location: 'Manipal, Karnataka',
    credential: 'Institution of Eminence',
    rankNote: 'NIRF Rank 3 amongst all universities',
    description:
      'Flagship Manipal university offering top-ranked online MBA, MCA, MSc in Business Analytics & Data Science, BBA, BCom Professional, and PGCP programs.',
    cardBg: 'bg-[#CDE8FF]',
    image: IMAGES.campusMahe,
    courseCount: 10,
  },
  {
    id: 'SMU',
    name: 'Sikkim Manipal University',
    location: 'Gangtok, Sikkim',
    credential: 'NAAC A+ Accredited',
    rankNote: 'UGC-Entitled Heritage Institution',
    description:
      'Pioneering accessible higher education with comprehensive online MBA, MCA, MCom, MA, BBA, BCA, BCom, and BA programs crafted for strong academic foundations.',
    cardBg: 'bg-[#C9F5F6]',
    image: IMAGES.campusSmu,
    courseCount: 8,
  },
];

export const COURSES: CourseItem[] = [
  {
    id: 'mba-mahe',
    shortTag: 'Online MBA',
    title: 'Master of Business Administration',
    category: 'Masters',
    universityId: 'MAHE',
    universityName: 'Manipal Academy of Higher Education',
    highlightNote: 'Top Ranked · Working Professionals · IRM Pathway',
    duration: '24 months',
    feeInr: 'INR 2,92,000',
    emiFrom: 'INR 12,167/mo',
    rating: '4.9',
    primaryBadge: 'Top Ranked',
    secondaryBadge: 'For Working Professionals',
    partnerBadge: 'IRM Pathway',
    image: IMAGES.mbaPresentation,
    eligibility: 'Bachelor’s degree with 50% marks + minimum 1 year work experience',
    accreditation: 'NIRF Rank 3 University · UGC-Entitled · NAAC A++',
    overview:
      'Designed for ambitious mid-career professionals aiming for leadership roles. Combines live weekend faculty sessions, real-world Harvard-style case analysis, and 10 elective tracks including Finance, Analytics, and Healthcare.',
    specializations: ['Finance', 'Marketing', 'Analytics & Data Science', 'Healthcare Management', 'Operations Management', 'HRM'],
    semesters: [
      { term: 'Semester 1', subjects: ['Accounting for Managers', 'Organizational Behaviour', 'Managerial Economics', 'Quantitative Methods'] },
      { term: 'Semester 2', subjects: ['Corporate Finance', 'Marketing Management', 'Operations & Supply Chain', 'Business Research Methods'] },
      { term: 'Semester 3', subjects: ['Strategic Management', 'Elective Track Core I', 'Elective Track Core II', 'Business Ethics & Governance'] },
      { term: 'Semester 4', subjects: ['International Business', 'Capstone Industry Project', 'Elective Specialization III', 'Leadership Lab'] },
    ],
    careerOutcomes: ['Product & Strategy Manager', 'Financial Controller', 'Business Analytics Lead', 'Operations Director'],
  },
  {
    id: 'mba-muj',
    shortTag: 'Online MBA',
    title: 'Master of Business Administration',
    category: 'Masters',
    universityId: 'MUJ',
    universityName: 'Manipal University Jaipur',
    highlightNote: 'Most Popular · Dual Specialization',
    duration: '24 months',
    feeInr: 'INR 1,84,000',
    emiFrom: 'INR 7,667/mo',
    rating: '4.9',
    primaryBadge: 'Most Popular',
    secondaryBadge: 'Super/Dual Specialization',
    image: IMAGES.bbaCollaboration,
    eligibility: 'Bachelor’s degree from a recognized university (50% general, 45% reserved)',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled · WES Recognized',
    overview:
      'India’s flagship flexible online MBA offering 13 career-focused dual specializations, complimentary Coursera access, and placement assistance across 500+ hiring partners.',
    specializations: ['Finance', 'HRM', 'Marketing', 'Analytics & Data Science', 'BFSI', 'IT & FinTech', 'Operations Management'],
    semesters: [
      { term: 'Semester 1', subjects: ['Management Process & OB', 'Business Communication', 'Statistics for Management', 'Financial & Management Accounting'] },
      { term: 'Semester 2', subjects: ['Production & Operations', 'Financial Management', 'Marketing Management', 'Human Resource Management'] },
      { term: 'Semester 3', subjects: ['Research Methodology', 'Legal Aspects of Business', 'Dual Specialization Core I & II'] },
      { term: 'Semester 4', subjects: ['Strategic Management & Policy', 'International Business', 'Project Work & Viva'] },
    ],
    careerOutcomes: ['Management Consultant', 'Marketing Manager', 'HR Business Partner', 'Investment Analyst'],
  },
  {
    id: 'mba-smu',
    shortTag: 'Online MBA',
    title: 'Master of Business Administration',
    category: 'Masters',
    universityId: 'SMU',
    universityName: 'Sikkim Manipal University',
    highlightNote: 'Dual Specialization · Affordable Fees',
    duration: '24 months',
    feeInr: 'INR 1,20,000',
    emiFrom: 'INR 5,000/mo',
    rating: '4.8',
    primaryBadge: 'Dual Specialization',
    secondaryBadge: 'Value Choice',
    image: IMAGES.mbaPresentation,
    eligibility: 'Bachelor’s degree from a recognized university (50% general, 45% reserved)',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled · AICTE Approved',
    overview:
      'Accessible online MBA from Sikkim Manipal University featuring dual specializations across Marketing, Finance, HR, Systems, Operations & Supply Chain, and Healthcare.',
    specializations: ['Marketing', 'Finance', 'Human Resources', 'Systems', 'Operations & Supply Chain', 'Healthcare'],
    semesters: [
      { term: 'Semester 1', subjects: ['Management & Organizational Behaviour', 'Business Communication', 'Statistics for Management', 'Financial Accounting'] },
      { term: 'Semester 2', subjects: ['Marketing Management', 'Financial Management', 'Human Resource Management', 'Operations Management'] },
      { term: 'Semester 3', subjects: ['Research Methodology', 'Legal Aspects of Business', 'Dual Specialization Electives'] },
      { term: 'Semester 4', subjects: ['Strategic Management', 'International Business', 'Capstone Project'] },
    ],
    careerOutcomes: ['Business Manager', 'Marketing Lead', 'Financial Analyst', 'HR Operations Manager'],
  },
  {
    id: 'mca-muj',
    shortTag: 'Online MCA',
    title: 'Master of Computer Applications',
    category: 'Masters',
    universityId: 'MUJ',
    universityName: 'Manipal University Jaipur',
    highlightNote: 'Most Popular · Cloud & AI Specializations',
    duration: '24 months',
    feeInr: 'INR 1,64,000',
    emiFrom: 'INR 6,833/mo',
    rating: '4.8',
    primaryBadge: 'Most Popular',
    secondaryBadge: 'In-Demand Specializations',
    image: IMAGES.mcaCoding,
    eligibility: 'Bachelor’s degree in Computer Science, IT, or Maths at 10+2 / graduation level',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled · AICTE Approved',
    overview:
      'Build mastery across full-stack cloud architecture, machine learning, and enterprise security through hands-on coding sandboxes, virtual labs, and guided capstone deployments.',
    specializations: ['AI & Machine Learning', 'Cybersecurity', 'Cloud Computing', 'Full-Stack Engineering'],
    semesters: [
      { term: 'Semester 1', subjects: ['Computational Mathematics', 'Programming in C & Python', 'Computer Organization', 'Database Management Systems'] },
      { term: 'Semester 2', subjects: ['Data Structures & Algorithms', 'Operating Systems', 'Object-Oriented Java', 'Software Engineering'] },
      { term: 'Semester 3', subjects: ['Cloud Native Systems', 'Machine Learning Foundations', 'Cybersecurity & Cryptography', 'Web Technologies'] },
      { term: 'Semester 4', subjects: ['Deep Learning Applications', 'Distributed Computing', 'Major Industry Capstone'] },
    ],
    careerOutcomes: ['Software Architect', 'ML Engineer', 'Cloud Security Specialist', 'Full-Stack Lead'],
  },
  {
    id: 'mca-mahe',
    shortTag: 'Online MCA',
    title: 'Master of Computer Applications',
    category: 'Masters',
    universityId: 'MAHE',
    universityName: 'Manipal Academy of Higher Education',
    highlightNote: 'For Working Professionals · Enterprise Systems',
    duration: '24 months',
    feeInr: 'INR 2,20,000',
    emiFrom: 'INR 9,167/mo',
    rating: '4.7',
    secondaryBadge: 'For Working Professionals',
    image: IMAGES.placementMale,
    eligibility: 'Bachelor’s degree in Computer Applications, IT, or Science with Mathematics',
    accreditation: 'NIRF Rank 3 University · UGC-Entitled · NAAC A++',
    overview:
      'Advanced postgraduate computer applications degree from MAHE built for working software engineers seeking specialization in cloud architecture, AI engineering, and scalable systems.',
    specializations: ['Cloud Architecture', 'Artificial Intelligence', 'Enterprise Security'],
    semesters: [
      { term: 'Semester 1', subjects: ['Advanced Data Structures', 'Software Architecture', 'Python & Systems Design', 'Database Engineering'] },
      { term: 'Semester 2', subjects: ['Distributed Systems', 'Cloud Native Platforms', 'Applied Machine Learning', 'DevOps Practices'] },
      { term: 'Semester 3', subjects: ['Enterprise Cybersecurity', 'Microservices & APIs', 'Big Data Processing'] },
      { term: 'Semester 4', subjects: ['AI Systems Capstone', 'Engineering Leadership Project'] },
    ],
    careerOutcomes: ['Senior Software Engineer', 'Cloud Solutions Architect', 'Tech Lead', 'Platform Engineer'],
  },
  {
    id: 'mca-smu',
    shortTag: 'Online MCA',
    title: 'Master of Computer Applications',
    category: 'Masters',
    universityId: 'SMU',
    universityName: 'Sikkim Manipal University',
    highlightNote: 'AI, Cloud & Cybersecurity Electives',
    duration: '24 months',
    feeInr: 'INR 1,10,000',
    emiFrom: 'INR 4,583/mo',
    rating: '4.7',
    secondaryBadge: 'Career-Focused IT',
    image: IMAGES.mcaCoding,
    eligibility: 'Bachelor’s degree in BCA/BSc IT or any graduation with Mathematics at 10+2',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled · AICTE Approved',
    overview:
      'Build advanced software engineering and applied computing capabilities through Sikkim Manipal University’s online MCA covering AI & ML, Data Science, Cloud Technology, and Cybersecurity.',
    specializations: ['AI & Machine Learning', 'Data Science', 'Cloud Technology', 'Cybersecurity'],
    semesters: [
      { term: 'Semester 1', subjects: ['Discrete Mathematics', 'Programming in C & Python', 'Computer Architecture', 'Relational DBMS'] },
      { term: 'Semester 2', subjects: ['Data Structures & Algorithms', 'Operating Systems', 'Object-Oriented Java', 'Software Engineering'] },
      { term: 'Semester 3', subjects: ['Cloud Infrastructure', 'Applied Machine Learning', 'Web Engineering & APIs'] },
      { term: 'Semester 4', subjects: ['Cybersecurity Systems', 'Industry Capstone Project'] },
    ],
    careerOutcomes: ['Software Developer', 'Cloud Systems Engineer', 'Data Analyst', 'Cybersecurity Specialist'],
  },
  {
    id: 'msc-mahe',
    shortTag: 'Online MSc (BA)',
    title: 'MSc in Business Analytics',
    category: 'Masters',
    universityId: 'MAHE',
    universityName: 'Manipal Academy of Higher Education',
    highlightNote: 'Working Professionals · Applied Python & R',
    duration: '24 months',
    feeInr: 'INR 2,80,000',
    emiFrom: 'INR 11,667/mo',
    rating: '4.8',
    primaryBadge: 'Top Ranked',
    image: IMAGES.blogPrompt,
    eligibility: 'Graduate in Engineering, Science, Commerce, or Economics with Statistics/Maths',
    accreditation: 'NIRF Rank 3 University · UGC-Entitled · NAAC A++',
    overview:
      'Rigorous quantitative postgraduate degree combining statistical modelling, BI visualization, and executive decision analytics with real enterprise datasets.',
    specializations: ['Business Intelligence', 'Predictive Analytics', 'Financial & Marketing Analytics'],
    semesters: [
      { term: 'Semester 1', subjects: ['Probability & Statistics', 'Programming in Python & R', 'Database Systems & SQL', 'Business Intelligence'] },
      { term: 'Semester 2', subjects: ['Applied Machine Learning', 'Econometrics & Forecasting', 'Data Visualization', 'Optimization Models'] },
      { term: 'Semester 3', subjects: ['Marketing & Financial Analytics', 'Supply Chain Analytics', 'Cloud Data Warehousing'] },
      { term: 'Semester 4', subjects: ['Decision Support Systems', 'Industry Dissertation Project'] },
    ],
    careerOutcomes: ['Business Analytics Lead', 'Quantitative Analyst', 'BI Architect', 'Analytics Consultant'],
  },
  {
    id: 'msc-ds-mahe',
    shortTag: 'Online MSc (DS)',
    title: 'MSc in Data Science',
    category: 'Masters',
    universityId: 'MAHE',
    universityName: 'Manipal Academy of Higher Education',
    highlightNote: 'Machine Learning, Deep Learning & Big Data',
    duration: '24 months',
    feeInr: 'INR 2,80,000',
    emiFrom: 'INR 11,667/mo',
    rating: '4.9',
    secondaryBadge: 'For Working Professionals',
    image: IMAGES.courseHighlightTablet,
    eligibility: 'Graduate with Mathematics, Statistics, or Computer Science background',
    accreditation: 'NIRF Rank 3 University · UGC-Entitled · NAAC A++',
    overview:
      'Master statistical foundations, machine learning pipelines, deep neural architectures, and big-data engineering with live virtual labs from MAHE.',
    specializations: ['Machine Learning', 'Deep Learning & NLP', 'Big Data Engineering'],
    semesters: [
      { term: 'Semester 1', subjects: ['Mathematical Foundations', 'Statistical Inference', 'Python for Data Science', 'SQL & NoSQL Databases'] },
      { term: 'Semester 2', subjects: ['Supervised & Unsupervised ML', 'Time-Series Forecasting', 'Big Data Spark'] },
      { term: 'Semester 3', subjects: ['Deep Learning & Computer Vision', 'Natural Language Processing', 'MLOps & Deployment'] },
      { term: 'Semester 4', subjects: ['Capstone Data Science Research', 'Industry Thesis'] },
    ],
    careerOutcomes: ['Lead Data Scientist', 'ML Engineer', 'NLP Specialist', 'AI Research Engineer'],
  },
  {
    id: 'msc-math-muj',
    shortTag: 'Online MSc (Math)',
    title: 'Master of Science in Mathematics',
    category: 'Masters',
    universityId: 'MUJ',
    universityName: 'Manipal University Jaipur',
    highlightNote: 'Pure & Applied Mathematics · Data Science Electives',
    duration: '24 months',
    feeInr: 'INR 80,000',
    emiFrom: 'INR 3,333/mo',
    rating: '4.7',
    image: IMAGES.courseHighlightTablet,
    eligibility: 'Bachelor’s degree with Mathematics as a major or core subject',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled',
    overview:
      'Rigorous postgraduate mathematics degree from MUJ bridging classical analysis, algebra, and differential equations with modern computational science and econometrics.',
    specializations: ['Computational Science', 'Econometrics', 'Quantitative Modelling'],
    semesters: [
      { term: 'Semester 1', subjects: ['Real Analysis', 'Abstract Algebra', 'Ordinary Differential Equations', 'Discrete Mathematics'] },
      { term: 'Semester 2', subjects: ['Complex Analysis', 'Linear Algebra', 'Partial Differential Equations', 'Numerical Methods'] },
      { term: 'Semester 3', subjects: ['Topology', 'Functional Analysis', 'Probability & Mathematical Statistics'] },
      { term: 'Semester 4', subjects: ['Operations Research', 'Mathematical Modelling', 'Project Dissertation'] },
    ],
    careerOutcomes: ['Quantitative Researcher', 'Actuarial Analyst', 'Academic Lecturer', 'Operations Research Specialist'],
  },
  {
    id: 'mcom-muj',
    shortTag: 'Online MCom',
    title: 'Master of Commerce',
    category: 'Masters',
    universityId: 'MUJ',
    universityName: 'Manipal University Jaipur',
    highlightNote: 'NAAC A+ · Financial Markets & Taxation',
    duration: '24 months',
    feeInr: 'INR 1,08,000',
    emiFrom: 'INR 4,500/mo',
    rating: '4.7',
    image: IMAGES.mbaPresentation,
    eligibility: 'Bachelor’s degree in Commerce, Management, or Economics from a recognized university',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled',
    overview:
      'Designed by Manipal University Jaipur for finance and accounting professionals aiming to deepen expertise in corporate accounting, taxation, banking, and wealth management.',
    specializations: ['Corporate Accounting', 'Financial Markets', 'Taxation & Auditing'],
    semesters: [
      { term: 'Semester 1', subjects: ['Management Principles', 'Managerial Economics', 'Corporate Financial Accounting', 'Business Environment'] },
      { term: 'Semester 2', subjects: ['Cost & Management Accounting', 'Financial Management', 'Direct Tax Planning', 'Research Methodology'] },
      { term: 'Semester 3', subjects: ['Security Analysis & Portfolio Management', 'GST & Indirect Taxes', 'International Finance'] },
      { term: 'Semester 4', subjects: ['Corporate Governance & Ethics', 'Strategic Financial Management', 'Research Project'] },
    ],
    careerOutcomes: ['Corporate Accountant', 'Tax Consultant', 'Portfolio Analyst', 'Finance Controller'],
  },
  {
    id: 'mcom-smu',
    shortTag: 'Online MCom',
    title: 'Master of Commerce',
    category: 'Masters',
    universityId: 'SMU',
    universityName: 'Sikkim Manipal University',
    highlightNote: 'NAAC A+ · Corporate Accounting & Tax',
    duration: '24 months',
    feeInr: 'INR 1,08,000',
    emiFrom: 'INR 4,500/mo',
    rating: '4.7',
    image: IMAGES.mbaPresentation,
    eligibility: 'Bachelor’s degree in Commerce, Management, or Economics from a recognized university',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled',
    overview:
      'Advance your expertise in international financial reporting, corporate taxation, portfolio management, and statutory auditing with flexible online study from SMU.',
    specializations: ['Corporate Finance', 'Taxation & Auditing', 'Banking & Financial Markets'],
    semesters: [
      { term: 'Semester 1', subjects: ['Management Concepts', 'Managerial Economics', 'Advanced Financial Accounting', 'Corporate Laws'] },
      { term: 'Semester 2', subjects: ['Cost & Management Accounting', 'Financial Markets & Institutions', 'Direct Tax Laws', 'Research Methods'] },
      { term: 'Semester 3', subjects: ['International Financial Management', 'GST & Indirect Taxes', 'Security Analysis'] },
      { term: 'Semester 4', subjects: ['Strategic Financial Policy', 'Corporate Governance', 'Master Dissertation'] },
    ],
    careerOutcomes: ['Senior Financial Accountant', 'Tax Advisory Associate', 'Corporate Audit Manager', 'Wealth Advisor'],
  },
  {
    id: 'ma-jmc-muj',
    shortTag: 'Online MA (JMC)',
    title: 'MA in Journalism & Mass Communication',
    category: 'Masters',
    universityId: 'MUJ',
    universityName: 'Manipal University Jaipur',
    highlightNote: 'Digital Media, PR & Broadcast Journalism',
    duration: '24 months',
    feeInr: 'INR 80,000',
    emiFrom: 'INR 3,333/mo',
    rating: '4.8',
    secondaryBadge: 'Media & Communications',
    image: IMAGES.blogPrompt,
    eligibility: 'Bachelor’s degree in any discipline from a recognized university',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled',
    overview:
      'Master multimedia storytelling, broadcast journalism, corporate communication, digital PR, and media ethics with MUJ’s industry-driven online MA JMC degree.',
    specializations: ['Digital Journalism', 'Public Relations & Corporate Comms', 'Broadcast Production'],
    semesters: [
      { term: 'Semester 1', subjects: ['Communication Theories', 'Reporting & News Writing', 'Media Laws & Ethics', 'Print & Digital Design'] },
      { term: 'Semester 2', subjects: ['Broadcast Journalism', 'Advertising & Brand Strategy', 'Public Relations', 'Development Communication'] },
      { term: 'Semester 3', subjects: ['New Media & Podcasting', 'Film Appreciation', 'Communication Research'] },
      { term: 'Semester 4', subjects: ['Investigative Journalism', 'Media Management', 'Capstone Media Portfolio'] },
    ],
    careerOutcomes: ['Senior Content Strategist', 'PR & Communications Lead', 'Digital Journalist', 'Media Producer'],
  },
  {
    id: 'ma-econ-muj',
    shortTag: 'Online MA (Econ)',
    title: 'Master of Arts in Economics',
    category: 'Masters',
    universityId: 'MUJ',
    universityName: 'Manipal University Jaipur',
    highlightNote: 'Policy Research, Econometrics & Finance',
    duration: '24 months',
    feeInr: 'INR 80,000',
    emiFrom: 'INR 3,333/mo',
    rating: '4.7',
    image: IMAGES.bbaCollaboration,
    eligibility: 'Bachelor’s degree from a recognized university',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled',
    overview:
      'Build deep analytical command of microeconomic policy, macroeconomic modelling, international trade, and applied econometrics for policy and financial research roles.',
    specializations: ['Applied Econometrics', 'Public Policy', 'Financial Economics'],
    semesters: [
      { term: 'Semester 1', subjects: ['Microeconomic Analysis', 'Macroeconomic Theory', 'Mathematical Methods for Economics', 'Indian Economic Policy'] },
      { term: 'Semester 2', subjects: ['Basic Econometrics', 'Public Finance', 'International Trade & Finance', 'Growth & Development'] },
      { term: 'Semester 3', subjects: ['Monetary Economics', 'Environmental Economics', 'Applied Data Modelling'] },
      { term: 'Semester 4', subjects: ['Financial Markets & Institutions', 'Economic Research Dissertation'] },
    ],
    careerOutcomes: ['Economic Policy Analyst', 'Research Associate', 'Macro Strategist', 'Civil Services Aspirant'],
  },
  {
    id: 'ma-smu',
    shortTag: 'Online MA',
    title: 'Master of Arts (English, Political Science & Sociology)',
    category: 'Masters',
    universityId: 'SMU',
    universityName: 'Sikkim Manipal University',
    highlightNote: 'Choose English, Political Science, or Sociology',
    duration: '24 months',
    feeInr: 'INR 75,000',
    emiFrom: 'INR 3,125/mo',
    rating: '4.7',
    image: IMAGES.blogPrompt,
    eligibility: 'Bachelor’s degree in any discipline from a recognized university',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled',
    overview:
      'Postgraduate humanities degree from Sikkim Manipal University offering focused tracks in English Literature, Political Science, or Sociology for educators, policy specialists, and civil services aspirants.',
    specializations: ['MA in English', 'MA in Political Science', 'MA in Sociology'],
    semesters: [
      { term: 'Semester 1', subjects: ['Classical Foundations & Theory', 'Critical Research Methodology', 'Modern Perspectives'] },
      { term: 'Semester 2', subjects: ['Contemporary Literature / Political Thought', 'Comparative Studies', 'Social Structures'] },
      { term: 'Semester 3', subjects: ['Public Administration & Policy', 'Postcolonial / Cultural Studies', 'Elective Seminar'] },
      { term: 'Semester 4', subjects: ['Global Affairs / Literary Criticism', 'Master Thesis & Viva'] },
    ],
    careerOutcomes: ['Policy Researcher', 'Academic Educator', 'Editorial Director', 'Civil Services Candidate'],
  },
  {
    id: 'bba-muj',
    shortTag: 'Online BBA',
    title: 'Bachelor of Business Administration',
    category: 'Bachelors',
    universityId: 'MUJ',
    universityName: 'Manipal University Jaipur',
    highlightNote: 'Most Popular · Career-Ready Foundation',
    duration: '36 months',
    feeInr: 'INR 1,35,000',
    emiFrom: 'INR 3,750/mo',
    rating: '4.8',
    primaryBadge: 'Most Popular',
    secondaryBadge: 'Career-Ready Foundation',
    image: IMAGES.bbaCollaboration,
    eligibility: '10+2 pass from a recognized national or state board',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled',
    overview:
      'Build a versatile business foundation spanning entrepreneurship, digital marketing, financial accounting, and organizational leadership alongside live industry workshops.',
    specializations: ['Digital Marketing', 'Finance & Accounting', 'Entrepreneurship', 'Human Resource Management'],
    semesters: [
      { term: 'Year 1 (Sem 1–2)', subjects: ['Principles of Management', 'Business Economics', 'Financial Accounting', 'Business Statistics'] },
      { term: 'Year 2 (Sem 3–4)', subjects: ['Marketing Management', 'Corporate Finance', 'Human Resource Systems', 'Business Law'] },
      { term: 'Year 3 (Sem 5–6)', subjects: ['Strategic Management', 'E-Commerce & Digital Strategy', 'Specialization Electives & Project'] },
    ],
    careerOutcomes: ['Business Development Executive', 'Marketing Coordinator', 'Operations Analyst', 'Management Trainee'],
  },
  {
    id: 'bba-smu',
    shortTag: 'Online BBA',
    title: 'Bachelor of Business Administration',
    category: 'Bachelors',
    universityId: 'SMU',
    universityName: 'Sikkim Manipal University',
    highlightNote: 'Flexible UG Degree · Industry Electives',
    duration: '36 months',
    feeInr: 'INR 90,000',
    emiFrom: 'INR 2,500/mo',
    rating: '4.7',
    image: IMAGES.courseFinderBanner,
    eligibility: '10+2 pass from a recognized board',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled',
    overview:
      'Comprehensive 3-year undergraduate management degree from Sikkim Manipal University designed to prepare fresh 10+2 graduates and working learners for corporate management roles.',
    specializations: ['General Management', 'Marketing', 'Finance & Banking'],
    semesters: [
      { term: 'Year 1 (Sem 1–2)', subjects: ['Business Organization', 'Financial Accounting', 'Microeconomics', 'Business Communication'] },
      { term: 'Year 2 (Sem 3–4)', subjects: ['Marketing Management', 'Organizational Behaviour', 'Cost Accounting', 'HR Management'] },
      { term: 'Year 3 (Sem 5–6)', subjects: ['Strategic Management', 'Entrepreneurship Development', 'Capstone Project'] },
    ],
    careerOutcomes: ['Management Trainee', 'Sales & Marketing Executive', 'HR Associate', 'Operations Coordinator'],
  },
  {
    id: 'bba-mahe',
    shortTag: 'Online BBA',
    title: 'Bachelor of Business Administration',
    category: 'Bachelors',
    universityId: 'MAHE',
    universityName: 'Manipal Academy of Higher Education',
    highlightNote: 'NIRF Rank 3 University · Global Curriculum',
    duration: '36 months',
    feeInr: 'INR 1,80,000',
    emiFrom: 'INR 5,000/mo',
    rating: '4.8',
    primaryBadge: 'Top Ranked',
    image: IMAGES.mbaPresentation,
    eligibility: '10+2 pass from a recognized national or international board',
    accreditation: 'NIRF Rank 3 University · UGC-Entitled · NAAC A++',
    overview:
      'Undergraduate business administration program from MAHE delivering foundational leadership, quantitative analytics, corporate finance, and global market strategy.',
    specializations: ['Business Analytics', 'Digital Marketing', 'Finance'],
    semesters: [
      { term: 'Year 1 (Sem 1–2)', subjects: ['Foundations of Management', 'Business Mathematics', 'Accounting Principles', 'Managerial Economics'] },
      { term: 'Year 2 (Sem 3–4)', subjects: ['Corporate Finance', 'Marketing Strategy', 'Operations & Supply Chain', 'Business Analytics'] },
      { term: 'Year 3 (Sem 5–6)', subjects: ['International Business', 'Strategic Leadership', 'Capstone Business Project'] },
    ],
    careerOutcomes: ['Junior Business Analyst', 'Brand Associate', 'Financial Analyst', 'Product Operations Executive'],
  },
  {
    id: 'bca-muj',
    shortTag: 'Online BCA',
    title: 'Bachelor of Computer Applications',
    category: 'Bachelors',
    universityId: 'MUJ',
    universityName: 'Manipal University Jaipur',
    highlightNote: 'In-Demand · Cloud & Web Development',
    duration: '36 months',
    feeInr: 'INR 1,35,000',
    emiFrom: 'INR 3,750/mo',
    rating: '4.8',
    image: IMAGES.mcaCoding,
    eligibility: '10+2 pass from a recognized board',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled',
    overview:
      'Launch your software engineering career with structured training in Python, Java, modern web frameworks, cloud infrastructure, and database engineering.',
    specializations: ['Cloud & Security', 'Data Science', 'Full-Stack Web Apps'],
    semesters: [
      { term: 'Year 1 (Sem 1–2)', subjects: ['Programming Fundamentals in C', 'Discrete Mathematics', 'Digital Logic', 'Python Programming'] },
      { term: 'Year 2 (Sem 3–4)', subjects: ['Data Structures & Algorithms', 'DBMS & SQL', 'Java & OOP', 'Computer Networks'] },
      { term: 'Year 3 (Sem 5–6)', subjects: ['Cloud Computing Essentials', 'Full-Stack Web Engineering', 'Capstone Software Project'] },
    ],
    careerOutcomes: ['Junior Software Engineer', 'Web Developer', 'Cloud Support Associate', 'Database Administrator'],
  },
  {
    id: 'bca-smu',
    shortTag: 'Online BCA',
    title: 'Bachelor of Computer Applications',
    category: 'Bachelors',
    universityId: 'SMU',
    universityName: 'Sikkim Manipal University',
    highlightNote: 'Core Programming · Web & Database Labs',
    duration: '36 months',
    feeInr: 'INR 90,000',
    emiFrom: 'INR 2,500/mo',
    rating: '4.7',
    image: IMAGES.mcaCoding,
    eligibility: '10+2 pass from a recognized board',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled',
    overview:
      'Acquire practical coding proficiency in C, Python, Java, database systems, and web technologies through Sikkim Manipal University’s accessible online BCA program.',
    specializations: ['Software Development', 'Database Systems', 'Web Technologies'],
    semesters: [
      { term: 'Year 1 (Sem 1–2)', subjects: ['Fundamentals of IT', 'C Programming', 'Mathematics for Computing', 'Web Design Basics'] },
      { term: 'Year 2 (Sem 3–4)', subjects: ['Data Structures', 'Relational DBMS', 'Object-Oriented Java', 'Operating Systems'] },
      { term: 'Year 3 (Sem 5–6)', subjects: ['Software Engineering', 'Cloud & Network Security', 'Major BCA Project'] },
    ],
    careerOutcomes: ['Software Trainee', 'Frontend Developer', 'IT Support Analyst', 'QA Engineer'],
  },
  {
    id: 'bcom-muj',
    shortTag: 'Online BCom',
    title: 'Bachelor of Commerce',
    category: 'Bachelors',
    universityId: 'MUJ',
    universityName: 'Manipal University Jaipur',
    highlightNote: 'NAAC A+ · Accounting, Taxation & E-Commerce',
    duration: '36 months',
    feeInr: 'INR 1,05,000',
    emiFrom: 'INR 2,917/mo',
    rating: '4.7',
    image: IMAGES.bbaCollaboration,
    eligibility: '10+2 pass from a recognized board',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled',
    overview:
      'Career-ready online BCom from Manipal University Jaipur integrating modern corporate accounting, GST compliance, financial management, and digital commerce.',
    specializations: ['Corporate Accounting', 'Taxation & GST', 'Financial Management'],
    semesters: [
      { term: 'Year 1 (Sem 1–2)', subjects: ['Financial Accounting', 'Business Economics', 'Business Organization', 'Mercantile Law'] },
      { term: 'Year 2 (Sem 3–4)', subjects: ['Corporate Accounting', 'Cost Accounting', 'Income Tax Law', 'Company Law'] },
      { term: 'Year 3 (Sem 5–6)', subjects: ['Management Accounting', 'Auditing & Assurance', 'GST & Digital Banking'] },
    ],
    careerOutcomes: ['Accounts Executive', 'Tax Analyst', 'Audit Associate', 'Corporate Finance Trainee'],
  },
  {
    id: 'bcom-smu',
    shortTag: 'Online BCom',
    title: 'Bachelor of Commerce',
    category: 'Bachelors',
    universityId: 'SMU',
    universityName: 'Sikkim Manipal University',
    highlightNote: 'Flexible Schedule · Banking & Finance Ready',
    duration: '36 months',
    feeInr: 'INR 75,000',
    emiFrom: 'INR 2,083/mo',
    rating: '4.7',
    image: IMAGES.bbaCollaboration,
    eligibility: '10+2 pass from a recognized board',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled',
    overview:
      'A comprehensive commerce degree ideal for aspiring Chartered Accountants, banking professionals, and finance analysts seeking an accredited online credential.',
    specializations: ['Accounting & Finance', 'Banking & Insurance', 'Corporate Law'],
    semesters: [
      { term: 'Year 1 (Sem 1–2)', subjects: ['Financial Accounting', 'Business Organization', 'Micro & Macro Economics', 'Business Law'] },
      { term: 'Year 2 (Sem 3–4)', subjects: ['Corporate Accounting', 'Cost Accounting', 'Income Tax Law', 'Banking Theory'] },
      { term: 'Year 3 (Sem 5–6)', subjects: ['Auditing & Assurance', 'Financial Management', 'E-Commerce & GST Compliance'] },
    ],
    careerOutcomes: ['Accounts Executive', 'Tax Associate', 'Banking Officer', 'Financial Operations Analyst'],
  },
  {
    id: 'bcom-pro-mahe',
    shortTag: 'Online BCom (Pro)',
    title: 'BCom Professional (ACCA Integrated)',
    category: 'Bachelors',
    universityId: 'MAHE',
    universityName: 'Manipal Academy of Higher Education',
    highlightNote: 'ACCA Pathway · Global Accounting Credential',
    duration: '36 months',
    feeInr: 'INR 2,94,000',
    emiFrom: 'INR 8,167/mo',
    rating: '4.9',
    primaryBadge: 'ACCA Integrated',
    partnerBadge: 'Global Finance',
    image: IMAGES.mbaPresentation,
    eligibility: '10+2 pass with minimum 50% marks from a recognized board',
    accreditation: 'NIRF Rank 3 University · UGC-Entitled · ACCA Aligned',
    overview:
      'Premium 3-year BCom Professional degree from MAHE aligned with ACCA papers to prepare commerce students for global Big 4 accounting and assurance careers.',
    specializations: ['International Financial Reporting', 'Audit & Assurance', 'Strategic Business Finance'],
    semesters: [
      { term: 'Year 1 (Sem 1–2)', subjects: ['Business & Technology', 'Management Accounting', 'Financial Accounting', 'Corporate & Business Law'] },
      { term: 'Year 2 (Sem 3–4)', subjects: ['Performance Management', 'Taxation', 'Financial Reporting', 'Audit & Assurance'] },
      { term: 'Year 3 (Sem 5–6)', subjects: ['Financial Management', 'Strategic Business Leadership', 'Corporate Ethics Capstone'] },
    ],
    careerOutcomes: ['ACCA Global Finance Associate', 'Big 4 Audit Analyst', 'IFRS Reporting Specialist', 'Corporate Treasury Analyst'],
  },
  {
    id: 'ba-smu',
    shortTag: 'Online BA',
    title: 'Bachelor of Arts (English, Political Science & Sociology)',
    category: 'Bachelors',
    universityId: 'SMU',
    universityName: 'Sikkim Manipal University',
    highlightNote: 'Civil Services & Media Foundation',
    duration: '36 months',
    feeInr: 'INR 75,000',
    emiFrom: 'INR 2,083/mo',
    rating: '4.6',
    image: IMAGES.blogPrompt,
    eligibility: '10+2 pass from a recognized board',
    accreditation: 'NAAC A+ Accredited · UGC-Entitled',
    overview:
      'Structured liberal arts curriculum combining Political Science, Sociology, and English Literature—ideal for civil services aspirants, policy researchers, and content leaders.',
    specializations: ['Political Science', 'Sociology', 'English Literature'],
    semesters: [
      { term: 'Year 1 (Sem 1–2)', subjects: ['Political Theory', 'Foundations of Sociology', 'Classical English Literature', 'Environmental Studies'] },
      { term: 'Year 2 (Sem 3–4)', subjects: ['Indian Government & Politics', 'Social Stratification', 'Modern Prose & Drama', 'Public Administration'] },
      { term: 'Year 3 (Sem 5–6)', subjects: ['International Relations', 'Research Methodology in Social Sciences', 'Editorial Communication'] },
    ],
    careerOutcomes: ['Policy & Research Analyst', 'Civil Services Aspirant', 'Editorial Writer', 'Public Relations Associate'],
  },
  {
    id: 'pgcp-ba-mahe',
    shortTag: 'PGCP Analytics',
    title: 'PG Certificate in Business Analytics',
    category: 'Certifications',
    universityId: 'MAHE',
    universityName: 'Manipal Academy of Higher Education',
    highlightNote: 'Executive Credential · Live Case Labs',
    duration: '12 months',
    feeInr: 'INR 1,10,000',
    emiFrom: 'INR 9,167/mo',
    rating: '4.8',
    primaryBadge: 'Executive Program',
    secondaryBadge: 'Live Case Labs',
    image: IMAGES.mbaPresentation,
    eligibility: 'Graduate in any discipline with basic quantitative aptitude',
    accreditation: 'MAHE Executive Education · NIRF Rank 3',
    overview:
      'Accelerate your transition into analytics leadership with practical training in SQL, Tableau, Power BI, predictive regression, and executive storytelling.',
    specializations: ['Descriptive & Predictive Analytics', 'BI Dashboards'],
    semesters: [
      { term: 'Term 1', subjects: ['Statistics for Decision Making', 'SQL & Data Wrangling', 'Visual Analytics with Power BI'] },
      { term: 'Term 2', subjects: ['Predictive Modelling in Python', 'Marketing & Supply Analytics', 'Capstone Business Case'] },
    ],
    careerOutcomes: ['Business Analyst', 'BI Specialist', 'Product Analytics Manager'],
  },
  {
    id: 'pgcp-ds-mahe',
    shortTag: 'PGCP Data Science',
    title: 'PG Certificate in Data Science & Machine Learning',
    category: 'Certifications',
    universityId: 'MAHE',
    universityName: 'Manipal Academy of Higher Education',
    highlightNote: 'Python, ML & Cloud Lab Mentorship',
    duration: '12 months',
    feeInr: 'INR 1,10,000',
    emiFrom: 'INR 9,167/mo',
    rating: '4.8',
    primaryBadge: 'Executive Program',
    image: IMAGES.courseHighlightTablet,
    eligibility: 'Bachelor’s degree with quantitative or programming fundamentals',
    accreditation: 'MAHE Executive Education · NIRF Rank 3',
    overview:
      'Fast-track 12-month postgraduate certificate from MAHE covering Python programming, statistical ML models, neural networks, and cloud data deployment.',
    specializations: ['Applied Machine Learning', 'Statistical Modelling'],
    semesters: [
      { term: 'Term 1', subjects: ['Python & Exploratory Data Analysis', 'Applied Statistics', 'Database Engineering'] },
      { term: 'Term 2', subjects: ['Supervised & Unsupervised ML', 'Deep Learning Basics', 'Capstone ML Project'] },
    ],
    careerOutcomes: ['Junior Data Scientist', 'ML Analyst', 'Data Engineer'],
  },
  {
    id: 'pgcp-supply-mahe',
    shortTag: 'PGCP Supply Chain',
    title: 'PG Certificate in Logistics & Supply Chain',
    category: 'Certifications',
    universityId: 'MAHE',
    universityName: 'Manipal Academy of Higher Education',
    highlightNote: 'Industry Ready · Global Operations Focus',
    duration: '12 months',
    feeInr: 'INR 98,000',
    emiFrom: 'INR 8,167/mo',
    rating: '4.7',
    image: IMAGES.bbaCollaboration,
    eligibility: 'Bachelor’s degree; working experience in operations preferred',
    accreditation: 'MAHE Executive Education · NIRF Rank 3',
    overview:
      'Master global procurement, lean warehousing, demand forecasting, and resilient multimodal supply chain networks taught by industry practitioners.',
    specializations: ['Procurement Strategy', 'Demand Planning & Logistics'],
    semesters: [
      { term: 'Term 1', subjects: ['Supply Chain Strategy', 'Inventory & Warehouse Analytics', 'Global Procurement'] },
      { term: 'Term 2', subjects: ['Freight & Multimodal Logistics', 'Lean Six Sigma Foundations', 'Industry Simulation Project'] },
    ],
    careerOutcomes: ['Supply Chain Manager', 'Procurement Lead', 'Logistics Operations Planner'],
  },
  {
    id: 'pgcp-ei-mahe',
    shortTag: 'PGCP Entrepreneurship',
    title: 'PG Certificate in Entrepreneurship & Innovation',
    category: 'Certifications',
    universityId: 'MAHE',
    universityName: 'Manipal Academy of Higher Education',
    highlightNote: 'Venture Building, Pitching & Growth',
    duration: '12 months',
    feeInr: 'INR 98,000',
    emiFrom: 'INR 8,167/mo',
    rating: '4.7',
    image: IMAGES.bbaCollaboration,
    eligibility: 'Graduates, startup founders, and aspiring product innovators',
    accreditation: 'MAHE Executive Education · NIRF Rank 3',
    overview:
      'Structured 12-month venture creation credential covering customer discovery, MVP design, venture finance, legal IP basics, and investor pitching.',
    specializations: ['Venture Creation', 'Product Innovation'],
    semesters: [
      { term: 'Term 1', subjects: ['Design Thinking & Ideation', 'Business Model Canvas', 'Startup Financial Planning'] },
      { term: 'Term 2', subjects: ['Go-To-Market Strategy', 'Fundraising & Term Sheets', 'Venture Pitch Capstone'] },
    ],
    careerOutcomes: ['Startup Founder', 'Corporate Innovation Lead', 'Venture Growth Manager'],
  },
  {
    id: 'cert-ai-muj',
    shortTag: 'Certificate AI',
    title: 'Executive Certificate in Generative AI & Prompt Engineering',
    category: 'Certifications',
    universityId: 'MUJ',
    universityName: 'Manipal University Jaipur',
    highlightNote: '6-Month Fast-Track · Hands-On AI Workflows',
    duration: '6 months',
    feeInr: 'INR 48,000',
    emiFrom: 'INR 8,000/mo',
    rating: '4.9',
    image: IMAGES.mcaCoding,
    eligibility: 'Graduates & working professionals from tech or business backgrounds',
    accreditation: 'Manipal University Jaipur Continuing Education',
    overview:
      'Learn structured prompt engineering, LLM workflow automation, retrieval-augmented applications, and enterprise AI governance in a compact 6-month executive sprint.',
    specializations: ['Applied GenAI', 'Enterprise Automation'],
    semesters: [
      { term: 'Module 1–3', subjects: ['LLM Foundations & Prompt Patterns', 'Workflow Automation & RAG Concepts', 'Responsible AI Deployment'] },
    ],
    careerOutcomes: ['AI Product Specialist', 'Automation Consultant', 'GenAI Strategy Lead'],
  },
];

export const SPECIALIZATIONS: SpecializationItem[] = [
  {
    id: 'spec-finance',
    title: 'Online MBA in Finance',
    degreeType: 'MBA',
    iconName: 'finance',
    linkedCourseId: 'mba-muj',
    summary: 'Corporate valuation, investment banking, risk analytics, and strategic capital allocation.',
    roles: ['Financial Analyst', 'Corporate Treasurer', 'Investment Associate'],
  },
  {
    id: 'spec-hrm',
    title: 'Online MBA in HRM',
    degreeType: 'MBA',
    iconName: 'hrm',
    linkedCourseId: 'mba-muj',
    summary: 'Talent strategy, people analytics, organizational transformation, and labour relations.',
    roles: ['HR Business Partner', 'Talent Acquisition Lead', 'People Operations Manager'],
  },
  {
    id: 'spec-analytics',
    title: 'Online MBA in Analytics & Data Science',
    degreeType: 'MBA',
    iconName: 'analytics',
    linkedCourseId: 'mba-mahe',
    summary: 'Data-driven executive decision making, BI visualization, and predictive modelling.',
    roles: ['Analytics Manager', 'Business Intelligence Lead', 'Strategy Consultant'],
  },
  {
    id: 'spec-operations',
    title: 'Online MBA in Operations Management',
    degreeType: 'MBA',
    iconName: 'operations',
    linkedCourseId: 'mba-mahe',
    summary: 'Lean manufacturing, Six Sigma quality control, and agile global supply networks.',
    roles: ['Operations Manager', 'Supply Chain Planner', 'Process Excellence Lead'],
  },
  {
    id: 'spec-marketing',
    title: 'Online MBA in Marketing',
    degreeType: 'MBA',
    iconName: 'marketing',
    linkedCourseId: 'mba-muj',
    summary: 'Brand architecture, performance acquisition, consumer insights, and omnichannel growth.',
    roles: ['Brand Manager', 'Growth Marketing Lead', 'Product Marketing Manager'],
  },
  {
    id: 'spec-aiml',
    title: 'Online MCA in AI & ML',
    degreeType: 'MCA',
    iconName: 'aiml',
    linkedCourseId: 'mca-muj',
    summary: 'Neural networks, natural language processing, and scalable ML model engineering.',
    roles: ['Machine Learning Engineer', 'Applied AI Developer', 'Data Engineer'],
  },
  {
    id: 'spec-cyber',
    title: 'Online MCA in Cybersecurity',
    degreeType: 'MCA',
    iconName: 'cyber',
    linkedCourseId: 'mca-muj',
    summary: 'Cloud defense, ethical hacking, network cryptography, and enterprise SOC operations.',
    roles: ['Security Architect', 'Cloud Security Analyst', 'Cyber Defense Lead'],
  },
  {
    id: 'spec-healthcare',
    title: 'Online MBA in Healthcare Management',
    degreeType: 'MBA',
    iconName: 'healthcare',
    linkedCourseId: 'mba-mahe',
    summary: 'Hospital administration, health-tech systems, clinical quality, and medical policy.',
    roles: ['Hospital Operations Head', 'Healthcare Consultant', 'Health-Tech PM'],
  },
  {
    id: 'spec-cloud',
    title: 'Online MCA in Cloud Computing',
    degreeType: 'MCA',
    iconName: 'cloud',
    linkedCourseId: 'mca-muj',
    summary: 'Distributed microservices, AWS/GCP infrastructure, DevOps automation, and containers.',
    roles: ['Cloud Solutions Architect', 'Site Reliability Engineer', 'DevOps Lead'],
  },
  {
    id: 'spec-supply',
    title: 'Online MBA in Supply Chain',
    degreeType: 'MBA',
    iconName: 'supply',
    linkedCourseId: 'mba-muj',
    summary: 'Strategic sourcing, logistics optimization, and resilient international trade flows.',
    roles: ['Procurement Manager', 'Logistics Head', 'Demand Planner'],
  },
  {
    id: 'spec-fintech',
    title: 'Online MBA in IT & FinTech',
    degreeType: 'MBA',
    iconName: 'fintech',
    linkedCourseId: 'mba-muj',
    summary: 'Digital payments, blockchain compliance, wealth-tech platforms, and core banking.',
    roles: ['FinTech Product Manager', 'Digital Banking Lead', 'Payments Strategist'],
  },
  {
    id: 'spec-intl',
    title: 'Online MBA in International Business',
    degreeType: 'MBA',
    iconName: 'intl',
    linkedCourseId: 'mba-mahe',
    summary: 'Cross-border trade policy, forex hedging, and global market expansion strategy.',
    roles: ['Global Trade Manager', 'Export Strategy Lead', 'International Expansion Head'],
  },
  {
    id: 'spec-bfsi',
    title: 'Online MBA in Banking & Finance',
    degreeType: 'MBA',
    iconName: 'finance',
    linkedCourseId: 'mba-muj',
    summary: 'Retail & corporate banking, treasury operations, credit risk, and financial regulation.',
    roles: ['Relationship Manager', 'Credit Risk Analyst', 'Treasury Associate'],
  },
  {
    id: 'spec-data-mca',
    title: 'Online MCA in Data Analytics',
    degreeType: 'MCA',
    iconName: 'analytics',
    linkedCourseId: 'mca-mahe',
    summary: 'Big-data pipelines, distributed databases, and predictive modeling for software systems.',
    roles: ['Data Engineer', 'BI Platform Architect', 'Analytics Developer'],
  },
  {
    id: 'spec-pm',
    title: 'Online MBA in Project Management',
    degreeType: 'MBA',
    iconName: 'operations',
    linkedCourseId: 'mba-muj',
    summary: 'Agile delivery governance, enterprise program budgeting, and risk mitigation.',
    roles: ['Technical Program Manager', 'PMO Lead', 'Delivery Head'],
  },
  {
    id: 'spec-retail',
    title: 'Online MBA in Retail Management',
    degreeType: 'MBA',
    iconName: 'marketing',
    linkedCourseId: 'mba-muj',
    summary: 'Omnichannel merchandising, consumer category planning, and D2C retail growth.',
    roles: ['Category Manager', 'Retail Operations Lead', 'E-Commerce Head'],
  },
];

export const IMPACT_STATS = [
  {
    value: '90+',
    label: 'Countries and 7,000+ towns & cities represented by our learners across the globe',
  },
  {
    value: '200k+',
    label: 'Learners have been empowered through Online Manipal',
  },
  {
    value: '93%',
    label: 'of students say their online degree has a positive ROI',
  },
  {
    value: '81%',
    label: 'of students find online is better than or equal to on-campus learning',
  },
];

export const ADVANTAGE_PILLARS = [
  {
    id: 'top-ranked',
    title: 'Degree from Top-Ranked Manipal Universities',
    description:
      'Earn UGC-entitled and AICTE-approved degrees from Manipal’s NAAC A+ / A++ accredited institutions.',
    accentBg: 'bg-[#FFE600]',
    iconType: 'diploma' as const,
  },
  {
    id: 'coursera',
    title: 'Learn with Coursera',
    description:
      'Explore 10K+ courses and professional certificates from leading universities and global tech companies.',
    accentBg: 'bg-[#9BE0FB]',
    iconType: 'coursera' as const,
  },
  {
    id: 'scholarships',
    title: 'Scholarships Up to 30%',
    description:
      'Avail scholarship benefits under merit, defense, Divyaang, alumni, and other financial aid categories.',
    accentBg: 'bg-[#F8C6DF]',
    iconType: 'scholarship' as const,
  },
  {
    id: 'placement',
    title: '100% Placement Assistance',
    description:
      'Join 40,000+ learners empowered with dedicated career coaching, resume labs, and 500+ hiring partners.',
    accentBg: 'bg-[#BCE6FB]',
    iconType: 'placement' as const,
  },
  {
    id: 'flexible',
    title: '100% Online & Flexible',
    description:
      'Attend live weekend faculty sessions, revise anytime with recorded classes, and take online proctored exams.',
    accentBg: 'bg-[#C9F5E3]',
    iconType: 'flexible' as const,
  },
];

export const PLACEMENT_STATS = [
  { value: '40,000+', label: 'Learners offered placement support' },
  { value: '25,000+', label: 'Opportunities created across roles' },
  { value: '500+', label: 'Active hiring partner companies' },
  { value: '2,500+', label: 'Verified job offers received' },
];

export const LEADING_RECRUITERS = [
  'Apollo Hospitals',
  'Medi Assist',
  'Birlasoft',
  'TCS',
  'Infosys',
  'Deloitte',
  'Accenture',
  'HDFC Bank',
  'Wipro',
  'Genpact',
];

export const IMMERSION_MOMENTS: ImmersionMoment[] = [
  {
    id: 'panorama-blr',
    title: 'Panorama 2026 — Bengaluru Learner Meetup',
    city: 'Bengaluru',
    date: 'October 2026',
    caption: 'Over 450 online MBA & MCA learners gathered for leadership panels, networking, and peer collaboration.',
    image: IMAGES.bbaCollaboration,
    isVideoHighlight: true,
  },
  {
    id: 'inauguration-lamp',
    title: 'Annual Convocation & Academic Conclave',
    city: 'Manipal',
    date: 'September 2026',
    caption: 'Deans, faculty mentors, and graduating cohorts celebrating milestone achievements on campus.',
    image: IMAGES.campusMahe,
  },
  {
    id: 'muj-heritage-walk',
    title: 'MUJ Campus Immersion Weekend',
    city: 'Jaipur',
    date: 'August 2026',
    caption: 'Two-day experiential residency featuring case workshops, faculty office hours, and the iconic Jaipur dome tour.',
    image: IMAGES.campusMuj,
  },
  {
    id: 'ekam-summit',
    title: 'Ekam Career & Tech Hackathon',
    city: 'Jaipur & Virtual',
    date: 'July 2026',
    caption: 'Cross-disciplinary student teams building live analytics and fintech prototypes with industry judges.',
    image: IMAGES.mcaCoding,
    isVideoHighlight: true,
  },
  {
    id: 'smu-retreat',
    title: 'Sikkim Academic Immersion Session',
    city: 'Gangtok',
    date: 'June 2026',
    caption: 'Interactive colloquium bringing together commerce, policy, and humanities scholars in the Eastern Himalayas.',
    image: IMAGES.campusSmu,
  },
];

export const COURSE_HIGHLIGHTS: CourseHighlightPreview[] = [
  {
    id: 'hl-finance',
    courseTitle: 'Online MBA · MAHE',
    topic: 'Strategic Corporate Valuation & Capital Structure',
    faculty: 'Prof. Arvind Shenoy',
    role: 'Chair of Finance & Strategy',
    duration: '14:20',
    keyTakeaways: [
      'Discounted Cash Flow sensitivity across high-growth SaaS vs manufacturing firms',
      'Weighted Average Cost of Capital adjustments in emerging markets',
      'Live spreadsheet walkthrough included in LMS',
    ],
    slides: [
      {
        heading: 'Learning Objectives',
        bullets: [
          'Evaluate enterprise value using DCF and comparable trading multiples',
          'Quantify optimal debt-to-equity leverage thresholds',
          'Interpret sensitivity tables for executive board presentations',
        ],
      },
      {
        heading: 'Key Valuation Formula',
        bullets: [
          'Enterprise Value = PV(Free Cash Flows) + PV(Terminal Value)',
          'Terminal Value = FCF(n+1) / (WACC − g)',
          'Always cross-check terminal growth against long-run nominal GDP',
        ],
      },
    ],
  },
  {
    id: 'hl-ml',
    courseTitle: 'Online MCA · MUJ',
    topic: 'Transformer Attention & Applied Prompt Engineering',
    faculty: 'Dr. Meera Subramanian',
    role: 'Associate Professor, AI Systems',
    duration: '18:45',
    keyTakeaways: [
      'Self-attention matrix intuition without heavy notation',
      'Designing deterministic evaluation harnesses for production LLM pipelines',
      'Hands-on Python notebook lab',
    ],
    slides: [
      {
        heading: 'Core Architecture',
        bullets: [
          'Token embeddings map sub-word units into dense semantic vectors',
          'Multi-head self-attention captures long-range contextual dependencies',
          'Temperature & top-p sampling trade off creativity vs precision',
        ],
      },
      {
        heading: 'Production Guardrails',
        bullets: [
          'Enforce structured JSON schema validation at output boundaries',
          'Ground domain queries with vector retrieval before generation',
        ],
      },
    ],
  },
  {
    id: 'hl-org',
    courseTitle: 'Online BBA · MUJ',
    topic: 'Competitive Positioning & Brand Architecture',
    faculty: 'Prof. Kavita Deshmukh',
    role: 'Faculty of Marketing Strategy',
    duration: '11:50',
    keyTakeaways: [
      'Differentiating value propositions in crowded consumer markets',
      'Customer lifetime value vs acquisition cost unit economics',
      'Case study on omnichannel retail scale-up',
    ],
    slides: [
      {
        heading: 'Positioning Framework',
        bullets: [
          'Identify target segment pain points backed by primary cohort data',
          'Define a single defensible differentiator over price-only competition',
          'Align messaging consistency across paid, organic, and retention loops',
        ],
      },
    ],
  },
];

export const FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'What is Online Manipal?',
    answer:
      'Online Manipal is the unified digital learning platform of the Manipal Education Group, offering UGC-entitled online undergraduate, postgraduate, and executive certificate programs from Manipal Academy of Higher Education (MAHE), Manipal University Jaipur (MUJ), and Sikkim Manipal University (SMU).',
  },
  {
    id: 'faq-2',
    question: 'Are online degrees at Online Manipal UGC approved?',
    answer:
      'Yes. All online degree programs offered by MAHE, Manipal University Jaipur, and Sikkim Manipal University are UGC-entitled under the University Grants Commission (Open and Distance Learning Programmes and Online Programmes) Regulations and carry the exact same recognition as on-campus degrees.',
  },
  {
    id: 'faq-3',
    question: 'How is an online degree program different from a distance education program?',
    answer:
      'Unlike traditional correspondence courses, Online Manipal programs deliver interactive live weekend classes, high-definition recorded lectures, digital e-libraries, continuous mentor support, peer discussion forums, and AI-assisted proctored online examinations.',
  },
  {
    id: 'faq-4',
    question: 'Are online degree programs from Manipal universities recognized and valid in India?',
    answer:
      'Yes. Per UGC Regulation 22, UGC-entitled online degrees are treated at par with conventional on-campus degrees for government jobs, competitive examinations, private sector employment, and higher studies in India and abroad (WES recognized).',
  },
  {
    id: 'faq-5',
    question: 'What are the benefits of pursuing online degree programs from Manipal universities?',
    answer:
      'Learners gain NAAC A+ / A++ accredited credentials, flexible 100% online study tailored to working schedules, complimentary access to 10,000+ Coursera courses, optional campus immersion meetups, merit scholarships up to 30%, and structured placement assistance.',
  },
  {
    id: 'faq-6',
    question: 'How are semester examinations conducted?',
    answer:
      'Examinations are conducted online via a secure, remotely proctored examination portal from your home or office. You only need a laptop/desktop with a working webcam, microphone, and stable internet connection.',
  },
  {
    id: 'faq-7',
    question: 'Are EMI options and scholarships available for tuition fees?',
    answer:
      'Yes. Zero-cost monthly EMI plans starting from INR 2,083/month are available along with scholarships of up to 30% for merit holders, defence personnel, Manipal alumni, government employees, and differently-abled learners.',
  },
  {
    id: 'faq-8',
    question: 'Do online learners receive alumni status and placement support?',
    answer:
      'Graduates receive official alumni status from their respective Manipal university along with lifetime access to alumni chapters, resume workshops, mock interviews, virtual job fairs, and referrals across 500+ hiring partners.',
  },
];

export const BLOGS: BlogArticle[] = [
  {
    id: 'blog-online-manipal-degree-valid',
    category: 'Career Guidance',
    date: '06 Dec 2026',
    readTime: '9 min read',
    title: 'Is a Degree from Online Manipal Valid? UGC, NAAC and AICTE Facts',
    excerpt:
      'Online Manipal degrees come from MAHE, MUJ, and SMU, three NAAC-accredited universities whose online programs are UGC-DEB entitled. This guide explains what that means, how AICTE fits in, and how to verify your program on official portals first.',
    author: 'Online Manipal Editorial Desk',
    image: '/assets/aistudio/Online_Manipal_UGC_Approval_Guide_d749a9dc.webp',
    paragraphs: [
      'You are going to spend several lakhs on acquiring a degree, but what keeps gnawing at you is the question of whether anyone will accept it or not. And rightly so. There is no dearth of online programs in India that seem fine on paper until you delve into the documents.',
      'Online Manipal degrees are offered by three NAAC-accredited universities—MAHE, Manipal University Jaipur, and Sikkim Manipal University—whose online programs hold UGC-DEB entitlement and carry the exact same legal recognition as conventional on-campus degrees.',
    ],
  },
  {
    id: 'blog-prompt-mba',
    category: 'AI · MBA',
    date: '26 Nov 2026',
    readTime: '8 min read',
    title: 'Prompt Engineering for MBA Students: A Practical Guide to Using AI for Business and Management',
    excerpt:
      'How business leaders structure analytical prompts for market sizing, financial scenario modelling, and executive memos without sacrificing judgement.',
    author: 'Dr. Rohan Kulkarni',
    image: IMAGES.blogPrompt,
    paragraphs: [
      'Business schools and corporate strategy teams increasingly expect MBA graduates to collaborate fluently with generative AI systems. Yet treating an LLM like a search bar produces generic, surface-level prose.',
      'Structured prompt engineering works best when you supply three explicit anchors: organizational context, decision constraints, and output schema. Instead of asking for a generic go-to-market plan, specify your target customer segment, unit economics ceiling, and regional regulatory boundaries.',
      'In Online Manipal MBA cohorts, learners apply structured prompt chains to stress-test financial assumptions, synthesize competitor filings, and draft crisp board briefs—always verifying quantitative outputs against primary spreadsheets.',
    ],
  },
  {
    id: 'blog-sales-mba',
    category: 'MBA · Career',
    date: '25 Nov 2026',
    readTime: '13 min read',
    title: 'How an MBA Helps Sales Executives Move into Management Roles',
    excerpt:
      'Transitioning from individual quota carrying to regional P&L ownership requires financial fluency, forecasting rigor, and cross-functional leadership.',
    author: 'Ananya Chatterjee',
    image: IMAGES.mbaPresentation,
    paragraphs: [
      'High-performing sales executives often hit a ceiling when moving toward Regional Manager or VP Commercial roles because territory execution differs sharply from P&L stewardship.',
      'An online MBA bridges this gap without forcing professionals to pause their income or forfeit active client accounts. Coursework in managerial accounting, pricing elasticity, and channel strategy translates directly into Monday morning pipeline reviews.',
      'Graduates who pair frontline revenue instincts with formal MBA analytical frameworks report faster promotions into strategic accounts and revenue operations leadership.',
    ],
  },
  {
    id: 'blog-nirf-rankings',
    category: 'General · Rankings',
    date: '25 Nov 2026',
    readTime: '6 min read',
    title: 'What are NIRF Rankings? How India’s Official University Ranking Works',
    excerpt:
      'Understanding the five Ministry of Education parameters—from Teaching & Research to Graduation Outcomes—before selecting an online university.',
    author: 'Manipal Editorial Desk',
    image: IMAGES.campusMahe,
    paragraphs: [
      'The National Institutional Ranking Framework (NIRF), established by the Ministry of Education, evaluates Indian universities across five weighted dimensions: Teaching, Learning & Resources; Research and Professional Practice; Graduation Outcomes; Outreach & Inclusivity; and Perception.',
      'Selecting an institution with sustained top-tier NIRF standing—such as Manipal Academy of Higher Education (Rank 3 amongst universities)—ensures your degree carries strong credibility with both domestic recruiters and international credential evaluators.',
      'Always verify both institutional NIRF/NAAC grade and UGC-DEB online entitlement status before enrolling in any digital degree program.',
    ],
  },
  {
    id: 'blog-marketing-analytics',
    category: 'Marketing · Analytics',
    date: '24 Nov 2026',
    readTime: '9 min read',
    title: 'Marketing Analytics: Complete Guide to Attribution, Cohort Retention & ROI',
    excerpt:
      'Why modern brand managers combine SQL cohort queries and multi-touch attribution with creative storytelling to optimize acquisition spend.',
    author: 'Siddharth Menon',
    image: IMAGES.mcaCoding,
    paragraphs: [
      'Marketing teams are accountable for measurable pipeline contribution rather than vanity impressions. Mastering cohort retention curves, payback periods, and marginal ROAS has become essential for every growth leader.',
      'Through applied specialization tracks in Marketing and Business Analytics, Online Manipal students practice building attribution dashboards and A/B test readouts using real campaign datasets.',
    ],
  },
];
