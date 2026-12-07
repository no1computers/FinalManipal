import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminRole,
  AdminUserPublic,
  BlogAuthor,
  BlogCategory,
  BlogPost,
  CmsSettings,
  MediaAsset,
} from '../src/types/cms.ts';

export interface AdminUserRecord extends AdminUserPublic {
  passwordHash: string;
  passwordSalt: string;
  recoveryHash: string;
}

export interface SessionRecord {
  tokenHash: string;
  adminId: string;
  expiresAt: string;
  createdAt: string;
}

export interface CmsDatabase {
  admins: AdminUserRecord[];
  sessions: SessionRecord[];
  categories: BlogCategory[];
  authors: BlogAuthor[];
  media: MediaAsset[];
  blogs: BlogPost[];
  settings: CmsSettings;
  deletedBlogIds: string[];
  deletedBlogSlugs: string[];
  deletedMediaIds: string[];
  seedInitialized: boolean;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'cms-store.json');

export const LOCKED_OWNER_EMAIL = (
  process.env.ADMIN_EMAIL?.trim().toLowerCase() || 'vidyasagarchaurasiya38@gmail.com'
);
const DEFAULT_OWNER_ID = 'adm-owner-vidyasagar';
const DEFAULT_OWNER_NAME = 'Vidyasagar Chaurasiya';
export const OWNER_CREDENTIALS_EPOCH = '2026-12-07T16:15:00.000Z';
const DEFAULT_OWNER_PASSWORD_SALT = '4db69f62afe8294dd594018500f38031';
const DEFAULT_OWNER_PASSWORD_HASH =
  '9ddbb06a1eab932ee7cf80199d5c1208610e95bda5f239f98dc3ddff975a3c834589da445540537151a3c4f99de62dc54221d51cb697f91705bd6b0d0dd22660';
const DEFAULT_OWNER_RECOVERY_HASH =
  '9c59a78c7a2c074c5d51a4104730a2f350da218d83d0a7d88171b5365f19b708';

function nowIso(): string {
  return new Date().toISOString();
}

export function getEnvAdminPassword(): string {
  const raw = (process.env.ADMIN_PASSWORD || '').trim();
  if (!raw || raw === '""' || raw === "''" || raw === 'MY_ADMIN_PASSWORD') {
    return '';
  }
  return raw;
}

export function buildLockedOwnerAdmin(): AdminUserRecord {
  const envPass = getEnvAdminPassword();
  const creds = envPass
    ? hashPassword(envPass)
    : { salt: DEFAULT_OWNER_PASSWORD_SALT, hash: DEFAULT_OWNER_PASSWORD_HASH };
  return {
    id: DEFAULT_OWNER_ID,
    name: DEFAULT_OWNER_NAME,
    email: LOCKED_OWNER_EMAIL,
    role: 'super_admin',
    passwordHash: creds.hash,
    passwordSalt: creds.salt,
    recoveryHash: DEFAULT_OWNER_RECOVERY_HASH,
    createdAt: OWNER_CREDENTIALS_EPOCH,
  };
}

export function ensureLockedOwnerAdmin(db: CmsDatabase): boolean {
  const existingOwner = db.admins.find(
    (a) => a.email.trim().toLowerCase() === LOCKED_OWNER_EMAIL
  );
  let changed = false;
  const epochMs = Date.parse(OWNER_CREDENTIALS_EPOCH);

  if (!existingOwner) {
    db.admins = [buildLockedOwnerAdmin()];
    db.sessions = [];
    changed = true;
  } else {
    if (db.admins.length !== 1) {
      db.admins = [existingOwner];
      changed = true;
    }
    if (existingOwner.email !== LOCKED_OWNER_EMAIL) {
      existingOwner.email = LOCKED_OWNER_EMAIL;
      changed = true;
    }
    if (existingOwner.role !== 'super_admin') {
      existingOwner.role = 'super_admin';
      changed = true;
    }
    const existingMs = Date.parse(existingOwner.createdAt || '');
    if (Number.isNaN(existingMs) || existingMs < epochMs) {
      const fresh = buildLockedOwnerAdmin();
      existingOwner.passwordHash = fresh.passwordHash;
      existingOwner.passwordSalt = fresh.passwordSalt;
      existingOwner.recoveryHash = fresh.recoveryHash;
      existingOwner.createdAt = fresh.createdAt;
      changed = true;
    }
    const envPass = getEnvAdminPassword();
    if (
      envPass &&
      !verifyPassword(envPass, existingOwner.passwordSalt, existingOwner.passwordHash)
    ) {
      const next = hashPassword(envPass);
      existingOwner.passwordHash = next.hash;
      existingOwner.passwordSalt = next.salt;
      changed = true;
    }
    const filteredSessions = db.sessions.filter((s) => s.adminId === existingOwner.id);
    if (filteredSessions.length !== db.sessions.length) {
      db.sessions = filteredSessions;
      changed = true;
    }
  }

  if (changed) {
    writeDb(db);
  }
  return changed;
}

export function createInitialSeed(): CmsDatabase {
  const created = '2026-11-24T09:00:00.000Z';

  const categories: BlogCategory[] = [
    {
      id: 'cat-career-guidance',
      name: 'Career Guidance',
      slug: 'career-guidance',
      description: 'Career transitions, industry roadmaps, interview prep, and growth advice.',
      createdAt: created,
    },
    {
      id: 'cat-education-news',
      name: 'Education News',
      slug: 'education-news',
      description: 'Latest UGC-DEB regulations, online higher education updates, and policy news.',
      createdAt: created,
    },
    {
      id: 'cat-online-bba',
      name: 'Online BBA',
      slug: 'online-bba',
      description: 'Online BBA curriculum, specializations, fees, and undergraduate career paths.',
      createdAt: created,
    },
    {
      id: 'cat-online-bca',
      name: 'Online BCA',
      slug: 'online-bca',
      description: 'Online BCA programming, cloud foundations, and IT career guides.',
      createdAt: created,
    },
    {
      id: 'cat-online-mba',
      name: 'Online MBA',
      slug: 'online-mba',
      description: 'Online MBA admissions, specializations, ROI, and leadership roles.',
      createdAt: created,
    },
    {
      id: 'cat-online-mca',
      name: 'Online MCA',
      slug: 'online-mca',
      description: 'Online MCA software engineering, AI/ML electives, and tech placements.',
      createdAt: created,
    },
    {
      id: 'cat-university-news',
      name: 'University News',
      slug: 'university-news',
      description: 'MAHE, Manipal University Jaipur, and Sikkim Manipal University announcements.',
      createdAt: created,
    },
    {
      id: 'cat-mba-career',
      name: 'MBA & Management',
      slug: 'mba-management',
      description: 'Executive MBA guides, leadership transitions, AI in management, and career ROI.',
      createdAt: created,
    },
    {
      id: 'cat-tech-ai',
      name: 'Technology & AI',
      slug: 'technology-ai',
      description: 'Online MCA, Data Science, Prompt Engineering, Cloud Computing, and Cybersecurity.',
      createdAt: created,
    },
    {
      id: 'cat-rankings',
      name: 'University Rankings & Admissions',
      slug: 'university-rankings-admissions',
      description: 'NIRF rankings, NAAC grades, UGC-DEB recognition, scholarships, and admission tips.',
      createdAt: created,
    },
    {
      id: 'cat-marketing',
      name: 'Marketing & Analytics',
      slug: 'marketing-analytics',
      description: 'Attribution modeling, growth analytics, brand architecture, and digital strategy.',
      createdAt: created,
    },
  ];

  const authors: BlogAuthor[] = [
    {
      id: 'auth-rohan',
      name: 'Dr. Rohan Kulkarni',
      role: 'Academic Advisor · Management & AI Systems',
      bio: 'Advises Online Manipal postgraduate cohorts on executive decision frameworks, generative AI workflows, and corporate strategy.',
      avatarUrl: '/src/assets/images/placement_graduate_male_1795718038293.jpg',
      email: 'editorial@onlinemanipal.edu',
      createdAt: created,
    },
    {
      id: 'auth-ananya',
      name: 'Ananya Chatterjee',
      role: 'Senior Career Strategist',
      bio: 'Mentors mid-career professionals transitioning from individual contributor sales and engineering roles into P&L management.',
      avatarUrl: '/src/assets/images/counsellor_online_manipal_1795792772232.jpg',
      email: 'careers@onlinemanipal.edu',
      createdAt: created,
    },
    {
      id: 'auth-editorial',
      name: 'Online Manipal Editorial Desk',
      role: 'Admissions & Accreditation Research Team',
      bio: 'Publishes verified guidance on UGC-entitled online degrees across MAHE, Manipal University Jaipur (MUJ), and Sikkim Manipal University (SMU).',
      avatarUrl: '/src/assets/images/campus_manipal_modern_1795718035391.jpg',
      email: 'admissions@onlinemanipal.edu',
      createdAt: created,
    },
  ];

  const media: MediaAsset[] = [
    {
      id: 'media-ugc-approval-guide',
      filename: 'Online_Manipal_UGC_Approval_Guide_d749a9dc.webp',
      url: '/assets/aistudio/Online_Manipal_UGC_Approval_Guide_d749a9dc.webp',
      alt: 'Is Online Manipal University UGC Approved and Valid (2027 Guide) - UGC-DEB Entitlement',
      title: 'Is Online Manipal University UGC Approved & Valid? (2027 Guide)',
      mimeType: 'image/webp',
      sizeBytes: 166000,
      width: 1672,
      height: 941,
      createdAt: created,
    },
    {
      id: 'media-blog-prompt',
      filename: 'blog_prompt_engineering.jpg',
      url: '/src/assets/images/blog_prompt_engineering_1795718036827.jpg',
      alt: 'MBA student practicing AI prompt engineering on laptop',
      title: 'Prompt Engineering for MBA Students',
      mimeType: 'image/jpeg',
      sizeBytes: 185000,
      width: 1200,
      height: 628,
      createdAt: created,
    },
    {
      id: 'media-mba-presentation',
      filename: 'course_mba_presentation.jpg',
      url: '/src/assets/images/course_mba_presentation_1795718034240.jpg',
      alt: 'Online MBA faculty and corporate leadership presentation',
      title: 'Online MBA Corporate Leadership',
      mimeType: 'image/jpeg',
      sizeBytes: 192000,
      width: 1200,
      height: 628,
      createdAt: created,
    },
    {
      id: 'media-campus-mahe',
      filename: 'campus_manipal_modern.jpg',
      url: '/src/assets/images/campus_manipal_modern_1795718035391.jpg',
      alt: 'Manipal Academy of Higher Education modern university campus',
      title: 'MAHE Campus Aerial View',
      mimeType: 'image/jpeg',
      sizeBytes: 210000,
      width: 1200,
      height: 628,
      createdAt: created,
    },
    {
      id: 'media-mca-coding',
      filename: 'course_mca_coding.jpg',
      url: '/src/assets/images/course_mca_coding_1795718034139.jpg',
      alt: 'Software engineer analyzing marketing analytics and Python dashboards',
      title: 'MCA & Analytics Lab',
      mimeType: 'image/jpeg',
      sizeBytes: 178000,
      width: 1200,
      height: 628,
      createdAt: created,
    },
    {
      id: 'media-campus-muj',
      filename: 'campus_jaipur_dome.jpg',
      url: '/src/assets/images/campus_jaipur_dome_1795718037800.jpg',
      alt: 'Manipal University Jaipur iconic dome architecture',
      title: 'Manipal University Jaipur Campus',
      mimeType: 'image/jpeg',
      sizeBytes: 204000,
      width: 1200,
      height: 628,
      createdAt: created,
    },
  ];

  const blogs: BlogPost[] = [
    {
      id: 'blog-online-manipal-degree-valid',
      websiteId: 'manipal',
      title: 'Is a Degree from Online Manipal Valid? UGC, NAAC and AICTE Facts',
      slug: 'is-a-degree-from-online-manipal-valid-ugc-naac-and-aicte-facts',
      excerpt:
        'Online Manipal degrees come from MAHE, MUJ, and SMU, three NAAC-accredited universities whose online programs are UGC-DEB entitled. This guide explains what that means, how AICTE fits in, and how to verify your program on official portals first.',
      contentHtml: `
        <h2>Is Online Manipal University UGC Approved and Valid? (2027 Guide)</h2>
        <p>You are going to spend several lakhs on acquiring a degree, but what keeps gnawing at you is the question of whether anyone will accept it or not. And rightly so. There is no dearth of online programs in India that seem fine on paper until you delve into the documents.</p>
        <p>So here's a quick way to save you from doing all the research yourself. Online Manipal degrees are valid; the universities offering them have the necessary UGC-DEB entitlement and NAAC accreditation, and you can verify every single approval on <a href="https://deb.ugc.ac.in/" target="_blank" rel="noopener noreferrer">https://deb.ugc.ac.in/</a> before you pay a rupee in fees.</p>
        <p>Under the University Grants Commission (Open and Distance Learning Programmes and Online Programmes) Regulations, 2020 and subsequent amendments, an online degree awarded by a UGC-entitled university carries the exact same legal weight as a conventional on-campus degree for private sector jobs, UPSC and PSU recruitments, and postgraduate admissions in India or abroad.</p>
        <h3>Who Runs Online Manipal? Meet the Three Universities</h3>
        <p>Online Manipal is not a standalone university itself—it is the unified digital education platform of the Manipal Education Group. When you enroll through Online Manipal, your admission, LMS coursework, proctored examinations, and final convocation degree come directly from one of three statutory Manipal universities:</p>
        <h4>Manipal Academy of Higher Education (MAHE)</h4>
        <p>Manipal Academy of Higher Education (MAHE), headquartered in Manipal, Karnataka, is an Institution of Eminence (IoE) recognized by the Ministry of Education. Holding NAAC A++ accreditation and ranked among India's top universities in NIRF, MAHE awards specialized online postgraduate degrees and executive programs including Online MBA, MSc in Data Science, MSc in Business Analytics, and PGCP credentials.</p>
        <p>Because MAHE is an Institution of Eminence with an A++ NAAC cycle score, its degrees enjoy wide international acceptance among multinational employers and overseas credential evaluators such as WES (World Education Services).</p>
        <h4>Manipal University Jaipur (MUJ)</h4>
        <p>Manipal University Jaipur (MUJ) is a NAAC A+ accredited private state university established by an Act of the Rajasthan State Legislature and recognized under Section 2(f) of the UGC Act, 1956. MUJ is one of the largest providers of UGC-entitled Online MBA, Online MCA, Online MCom, Online MA in JMC, Online BBA, Online BCA, and Online BCom programs across India.</p>
        <p>Every MUJ online graduate receives the exact same university degree certificate wording as on-campus graduates, without any "distance" or "correspondence" label reducing employer confidence.</p>
        <h4>Sikkim Manipal University (SMU)</h4>
        <p>Sikkim Manipal University (SMU), established in 1995 through a State Legislature Act in Sikkim and accredited with NAAC A+, delivers affordable UGC-entitled online degrees such as Online MBA, Online MCA, Online MCom, Online MA (English, Political Science &amp; Sociology), Online BA, and Online BCom. SMU serves learners seeking credible Manipal academics with flexible semester fees.</p>
        <h3>UGC Approved vs UGC-DEB Entitled: What the Words Mean</h3>
        <p>Students frequently search for "UGC approved online university," yet official government notifications use specific legal terminology. Understanding the distinction protects you from misleading claims by unaccredited edtech aggregators.</p>
        <ul>
          <li><strong>University Recognition (Section 2(f) / Section 3):</strong> Confirms the university itself was lawfully established and empowered to award degrees in India.</li>
          <li><strong>UGC-DEB Entitlement:</strong> Grants specific permission through the Distance Education Bureau (DEB) to deliver full-fledged degrees in 100% online mode.</li>
          <li><strong>Degree Equivalence (Regulation 22):</strong> Explicitly establishes that UGC-entitled online degrees are equivalent in academic and employment standing to conventional classroom degrees.</li>
        </ul>
        <h4>Why UGC Now Says "Entitled" Instead of "Recognized"</h4>
        <p>Under the 2020 ODL &amp; Online Regulations, top-performing institutions that meet strict NAAC CGPA thresholds (3.26 or above on a 4-point scale) or rank inside the NIRF Top 100 Universities category qualify for automatic <strong>entitlement</strong> to launch online programs after mandatory UGC-DEB compliance verification. Because MAHE, MUJ, and SMU meet these institutional benchmarks, UGC lists their programs as <strong>entitled</strong> on the official DEB portal rather than merely "provisionally recognized" year by year.</p>
        <div data-cms-block="lead-form" data-headline="Verify Your Eligible Online Manipal Degree" data-subtext="Get official UGC-DEB entitlement details, fee structure, and zero-cost EMI options from a Manipal counsellor." data-button-text="Check Eligibility"></div>
        <h3>NAAC Grades Behind Online Manipal</h3>
        <p>The National Assessment and Accreditation Council (NAAC) audits faculty research, curriculum rigor, digital infrastructure, governance, and student graduation outcomes before assigning an institutional grade. Only institutions maintaining elite NAAC standing are permitted to run UGC-entitled online degree tracks:</p>
        <ul>
          <li><strong>MAHE:</strong> NAAC A++ Accredited (Institution of Eminence, NIRF Rank 3 amongst Universities).</li>
          <li><strong>Manipal University Jaipur (MUJ):</strong> NAAC A+ Accredited State Private University.</li>
          <li><strong>Sikkim Manipal University (SMU):</strong> NAAC A+ Accredited State University.</li>
        </ul>
        <p>When recruiters or background-verification agencies check your degree, the awarding university's active NAAC grade and UGC listing confirm both institutional quality and regulatory standing.</p>
        <h3>Does AICTE Approval Matter for Online MBA and MCA?</h3>
        <p>A common point of confusion among working professionals is whether an Online MBA or Online MCA requires separate AICTE approval. Under settled Supreme Court precedent (<em>Bharathidasan University v. AICTE</em>) and UGC regulations, statutory universities established under Central or State Acts do <strong>not</strong> require separate AICTE approval to offer management or computer application degrees—that mandate applies to standalone autonomous institutes and affiliated colleges offering PGDM or campus technical programs.</p>
        <p>For Online MBA and Online MCA degrees awarded by MAHE, MUJ, or SMU, UGC-DEB entitlement is the sole governing statutory approval required—and where applicable, Manipal online MBA/MCA curricula align with AICTE model technical standards as part of UGC-DEB compliance.</p>
        <h3>How to Check UGC-DEB Status Yourself</h3>
        <p>Before submitting documents or paying tuition to any online university, complete this five-minute verification directly on official portals:</p>
        <ol>
          <li>Visit the official UGC Distance Education Bureau website at <a href="https://deb.ugc.ac.in/" target="_blank" rel="noopener noreferrer">deb.ugc.ac.in</a>.</li>
          <li>Open the <strong>List of Higher Educational Institutions (HEIs) entitled to offer Online Programmes</strong> for the current academic session.</li>
          <li>Look up your target awarding university—<strong>Manipal Academy of Higher Education (Karnataka)</strong>, <strong>Manipal University Jaipur (Rajasthan)</strong>, or <strong>Sikkim Manipal University (Sikkim)</strong>.</li>
          <li>Confirm the exact degree nomenclature (e.g., MBA, MCA, BBA, BCA, BCom, MCom) appears under the approved online programs column.</li>
          <li>Cross-verify that your admission receipt, student portal login, and fee payment go directly to the university's official online admission channel rather than a third-party franchise.</li>
        </ol>
        <p>By confirming UGC-DEB entitlement, NAAC grade, and university-level issuance first, you can enroll in an <a href="/#courses">Online Manipal degree program</a> with complete peace of mind for career growth, PSU eligibility, and global higher education.</p>
      `.trim(),
      status: 'published',
      categoryId: 'cat-career-guidance',
      categoryName: 'Career Guidance',
      categorySlug: 'career-guidance',
      tags: ['UGC Entitled', 'NAAC A+', 'AICTE Facts', 'Online Manipal Validity', 'MAHE', 'MUJ', 'SMU'],
      authorId: 'auth-editorial',
      authorName: 'Online Manipal Editorial Desk',
      authorRole: 'Admissions & Accreditation Research Team',
      authorBio: authors[2].bio,
      featuredImage: '/assets/aistudio/Online_Manipal_UGC_Approval_Guide_d749a9dc.webp',
      featuredImageAlt: 'Is Online Manipal University UGC Approved and Valid (2027 Guide) - UGC-DEB Entitlement',
      featuredImageTitle: 'Is Online Manipal University UGC Approved & Valid? (2027 Guide)',
      metaTitle: 'Online Manipal University: UGC-DEB, NAAC & AICTE Facts',
      metaDescription:
        'See how UGC-DEB entitlement, NAAC grades, and AICTE rules work, and how to verify your program before you enroll.',
      focusKeyword: 'Is Online Manipal degree valid',
      canonicalUrl: '',
      robots: 'index,follow',
      ogTitle: 'Is a Degree from Online Manipal Valid? UGC, NAAC and AICTE Facts',
      ogDescription:
        'See how UGC-DEB entitlement, NAAC grades, and AICTE rules work, and how to verify your Online Manipal program before you enroll.',
      ogImage: '/assets/aistudio/Online_Manipal_UGC_Approval_Guide_d749a9dc.webp',
      faqs: [
        {
          id: 'faq-valid-1',
          question: 'Is an Online Manipal degree valid for government jobs and UPSC?',
          answer:
            'Yes. Under UGC (ODL & Online Programmes) Regulations, UGC-DEB entitled online degrees from MAHE, MUJ, and SMU are equivalent to conventional on-campus degrees for central/state government jobs, PSU exams, and UPSC.',
        },
        {
          id: 'faq-valid-2',
          question: 'Does Online Manipal require separate AICTE approval for Online MBA or MCA?',
          answer:
            'No. Statutory UGC-recognized universities do not need separate AICTE approval for degree programs; UGC-DEB entitlement is the governing approval, and curricula align with national technical standards.',
        },
        {
          id: 'faq-valid-3',
          question: 'How can I verify my Online Manipal program before taking admission?',
          answer:
            'Check the official UGC Distance Education Bureau portal (deb.ugc.ac.in) under entitled Online HEIs for Manipal Academy of Higher Education, Manipal University Jaipur, or Sikkim Manipal University.',
        },
        {
          id: 'faq-valid-4',
          question: 'Will my degree certificate mention "Online" or "Distance" mode?',
          answer:
            'UGC-entitled online degrees from Manipal universities carry full university recognition and parity with on-campus degrees, issued directly by MAHE, MUJ, or SMU upon graduation.',
        },
      ],
      ctaEnabled: true,
      ctaHeading: 'Enroll in a UGC-Entitled Online Manipal Degree',
      ctaDescription:
        'Speak with an official admissions counsellor to verify program eligibility, fee plans, and scholarships up to 30%.',
      ctaButtonText: 'Apply Now',
      inlineFormEnabled: true,
      publishedAt: '2026-12-06T00:00:00.000Z',
      scheduledAt: null,
      createdAt: '2026-12-05T18:00:00.000Z',
      updatedAt: '2026-12-05T18:00:00.000Z',
    },
    {
      id: 'blog-prompt-mba',
      websiteId: 'manipal',
      title: 'Prompt Engineering for MBA Students: A Practical Guide to Using AI for Business and Management',
      slug: 'prompt-engineering-for-mba-students-practical-guide',
      excerpt:
        'How business leaders structure analytical prompts for market sizing, financial scenario modelling, and executive memos without sacrificing judgement.',
      contentHtml: `
        <p>Business schools and corporate strategy teams increasingly expect MBA graduates to collaborate fluently with generative AI systems. Yet treating a large language model like a search engine produces generic prose rather than boardroom-grade analysis. Mastering <strong>prompt engineering for MBA students</strong> bridges the gap between raw AI capability and disciplined management judgment.</p>
        <h2>Why Prompt Engineering Matters for Modern MBA Graduates</h2>
        <p>Management professionals spend significant hours synthesizing industry reports, drafting executive summaries, building SWOT matrices, and stress-testing market entry assumptions. When structured properly, AI accelerates first-draft research while allowing leaders to focus on capital allocation and stakeholder alignment.</p>
        <h3>The Three-Anchor Framework for Business Prompts</h3>
        <p>Instead of writing open-ended requests, define three explicit anchors in every analytical prompt:</p>
        <ul>
          <li><strong>Organizational Context:</strong> Specify industry vertical, company scale, geography, and margin structure.</li>
          <li><strong>Decision Constraints:</strong> Include budget caps, timeline horizons, compliance rules, and risk tolerance.</li>
          <li><strong>Output Schema:</strong> Request comparison tables, assumption sensitivity lists, or executive bullet memos.</li>
        </ul>
        <h2>High-Impact Use Cases Across Online MBA Specializations</h2>
        <p>In <a href="/#courses">Online Manipal MBA programs</a>, learners apply structured prompt workflows across Finance, Marketing, Operations, and Business Analytics capstones.</p>
        <h3>Financial Scenario Modelling &amp; Sensitivity Checks</h3>
        <p>Use AI to brainstorm downside macro catalysts—such as currency depreciation or raw-material inflation—before validating every number inside your primary discounted cash flow spreadsheet.</p>
        <div data-cms-block="apply-cta" data-cta-text="Apply Now for Online MBA"></div>
        <h2>Common Pitfalls to Avoid in Executive AI Workflows</h2>
        <p>Never paste confidential client contracts or unmasked financial statements into public tools, and always cross-check cited market sizes against primary audited filings. To explore UGC-entitled management tracks, review <a href="/#specializations">Online Manipal MBA Specializations</a> or connect with an academic counsellor below.</p>
      `.trim(),
      status: 'published',
      categoryId: 'cat-tech-ai',
      categoryName: 'Technology & AI',
      categorySlug: 'technology-ai',
      tags: ['Online MBA', 'Prompt Engineering', 'AI in Management', 'MAHE', 'MUJ'],
      authorId: 'auth-rohan',
      authorName: 'Dr. Rohan Kulkarni',
      authorRole: 'Academic Advisor · Management & AI Systems',
      authorBio: authors[0].bio,
      featuredImage: '/src/assets/images/blog_prompt_engineering_1795718036827.jpg',
      featuredImageAlt: 'MBA student applying prompt engineering workflows for business strategy on a laptop',
      featuredImageTitle: 'Prompt Engineering for MBA Students',
      metaTitle: 'Prompt Engineering for MBA Students | Online Manipal Guide',
      metaDescription:
        'Learn how MBA students use prompt engineering for market sizing, financial modelling, and executive decision-making with Online Manipal.',
      focusKeyword: 'prompt engineering for MBA students',
      canonicalUrl: '',
      robots: 'index,follow',
      ogTitle: 'Prompt Engineering for MBA Students | Online Manipal',
      ogDescription:
        'Practical frameworks for business students and working managers using generative AI in strategy, finance, and marketing.',
      ogImage: '/src/assets/images/blog_prompt_engineering_1795718036827.jpg',
      faqs: [
        {
          id: 'faq-pmba-1',
          question: 'Do Online Manipal MBA programs cover AI and analytics tools?',
          answer:
            'Yes. Both MAHE and Manipal University Jaipur integrate Business Analytics, Data Visualization, and Coursera AI certifications alongside core MBA subjects.',
        },
        {
          id: 'faq-pmba-2',
          question: 'Is coding required to learn prompt engineering for business roles?',
          answer:
            'No. Managerial prompt engineering focuses on structured problem framing, domain constraints, and critical verification rather than software engineering.',
        },
      ],
      ctaEnabled: true,
      ctaHeading: 'Advance Your Career with a UGC-Entitled Online MBA',
      ctaDescription: 'Compare Online MBA programs from MAHE, MUJ, and SMU with zero-cost EMI and scholarships up to 30%.',
      ctaButtonText: 'Apply Now',
      inlineFormEnabled: true,
      publishedAt: '2026-11-26T10:00:00.000Z',
      scheduledAt: null,
      createdAt: '2026-11-26T09:00:00.000Z',
      updatedAt: '2026-11-26T10:00:00.000Z',
    },
    {
      id: 'blog-sales-mba',
      websiteId: 'manipal',
      title: 'How an MBA Helps Sales Executives Move into Management Roles',
      slug: 'how-an-mba-helps-sales-executives-move-into-management-roles',
      excerpt:
        'Transitioning from individual quota carrying to regional P&L ownership requires financial fluency, forecasting rigor, and cross-functional leadership.',
      contentHtml: `
        <p>High-performing sales executives often hit an unexpected plateau when aiming for Regional Manager, Business Unit Head, or VP Commercial roles. Knowing how to close enterprise accounts does not automatically demonstrate readiness for P&amp;L ownership. That is why an <strong>MBA for sales executives</strong> remains one of the highest-ROI career catalysts.</p>
        <h2>Why Quota Execution Differs from Commercial Management</h2>
        <p>Moving from individual contributor to manager requires shifting from deal-level persuasion to portfolio-level unit economics. Senior leadership evaluates pipeline predictability, contribution margins, customer lifetime value, and channel conflict resolution.</p>
        <h3>Building Financial &amp; Pricing Fluency</h3>
        <p>Coursework in managerial accounting, working capital, and pricing elasticity enables sales leaders to defend margin targets during CFO reviews instead of relying solely on discounting.</p>
        <h2>How an Online MBA Fits Busy Field &amp; Revenue Schedules</h2>
        <p>Pausing a lucrative commission-earning role for two years carries steep opportunity cost. With <a href="/#courses">Online Manipal’s weekend live classes</a> and recorded LMS modules, quota-carrying professionals study without forfeiting active accounts or client relationships.</p>
        <div data-cms-block="lead-form"></div>
        <h2>Key MBA Specializations for Revenue Leaders</h2>
        <p>Sales professionals typically choose specializations in <strong>Marketing</strong>, <strong>Finance</strong>, or <strong>Analytics &amp; Data Science</strong> to transition smoothly into Strategic Account Leadership, Revenue Operations (RevOps), or Country Management.</p>
      `.trim(),
      status: 'published',
      categoryId: 'cat-mba-career',
      categoryName: 'MBA & Management',
      categorySlug: 'mba-management',
      tags: ['MBA for Sales', 'Leadership', 'Career Growth', 'Online MBA'],
      authorId: 'auth-ananya',
      authorName: 'Ananya Chatterjee',
      authorRole: 'Senior Career Strategist',
      authorBio: authors[1].bio,
      featuredImage: '/src/assets/images/course_mba_presentation_1795718034240.jpg',
      featuredImageAlt: 'Sales and business management executive presenting revenue strategy after MBA',
      featuredImageTitle: 'MBA for Sales Executives Career Path',
      metaTitle: 'How an MBA Helps Sales Executives Move into Management',
      metaDescription:
        'Discover how an online MBA equips sales executives with P&L fluency, forecasting skills, and leadership frameworks to step into management roles.',
      focusKeyword: 'MBA for sales executives',
      canonicalUrl: '',
      robots: 'index,follow',
      ogTitle: 'How an MBA Helps Sales Executives Move into Management',
      ogDescription:
        'Bridge the gap between individual quota delivery and regional P&L leadership with a UGC-entitled Online MBA.',
      ogImage: '/src/assets/images/course_mba_presentation_1795718034240.jpg',
      faqs: [
        {
          id: 'faq-smba-1',
          question: 'Can working sales professionals complete the Online MBA without quitting their job?',
          answer:
            'Yes. Live sessions are scheduled on weekends with 24/7 recorded access and flexible online proctored exams designed for working executives.',
        },
        {
          id: 'faq-smba-2',
          question: 'Which Online Manipal university is best for an MBA in Sales & Marketing?',
          answer:
            'Both Manipal University Jaipur (MUJ) and MAHE offer UGC-entitled Online MBA programs with Marketing and Analytics electives.',
        },
      ],
      ctaEnabled: true,
      ctaHeading: 'Ready to Step Into Leadership?',
      ctaDescription: 'Talk to an Online Manipal advisor about UGC-entitled MBA specializations tailored to working managers.',
      ctaButtonText: 'Apply Now',
      inlineFormEnabled: false,
      publishedAt: '2026-11-25T11:30:00.000Z',
      scheduledAt: null,
      createdAt: '2026-11-25T10:00:00.000Z',
      updatedAt: '2026-11-25T11:30:00.000Z',
    },
    {
      id: 'blog-nirf-rankings',
      websiteId: 'manipal',
      title: 'What are NIRF Rankings? How India’s Official University Ranking Works',
      slug: 'what-are-nirf-rankings-india-university-ranking-guide',
      excerpt:
        'Understanding the five Ministry of Education parameters—from Teaching & Research to Graduation Outcomes—before selecting an online university.',
      contentHtml: `
        <p>Choosing an online degree requires looking beyond marketing claims. One of the strongest quality benchmarks in India is the <strong>NIRF rankings</strong> framework published annually by the Ministry of Education, Government of India.</p>
        <h2>What Does NIRF Stand For?</h2>
        <p>The National Institutional Ranking Framework (NIRF) evaluates universities and colleges across standardized quantitative and perception metrics so students and employers can compare institutional credibility transparently.</p>
        <h3>The 5 Core NIRF Evaluation Parameters</h3>
        <ol>
          <li><strong>Teaching, Learning &amp; Resources (TLR):</strong> Faculty qualifications, student-faculty ratio, and academic infrastructure.</li>
          <li><strong>Research and Professional Practice (RP):</strong> Peer-reviewed publications, patents, and funded research grants.</li>
          <li><strong>Graduation Outcomes (GO):</strong> Exam pass rates, higher-study progression, and median placement packages.</li>
          <li><strong>Outreach and Inclusivity (OI):</strong> Regional diversity, gender balance, and financial aid access.</li>
          <li><strong>Peer Perception (PR):</strong> Survey scores from academic peers and top corporate recruiters.</li>
        </ol>
        <h2>Why NIRF &amp; NAAC Standing Matters for Online Degrees</h2>
        <p>Under UGC regulations, only high-performing institutions meeting strict NAAC and NIRF thresholds qualify to offer full-fledged UGC-entitled online degrees. For example, <a href="/#universities">Manipal Academy of Higher Education (MAHE)</a> holds NIRF Rank 3 among universities with NAAC A++ accreditation, while Manipal University Jaipur carries NAAC A+ status.</p>
        <div data-cms-block="apply-cta" data-cta-text="Explore Top-Ranked Online Degrees"></div>
      `.trim(),
      status: 'published',
      categoryId: 'cat-rankings',
      categoryName: 'University Rankings & Admissions',
      categorySlug: 'university-rankings-admissions',
      tags: ['NIRF Rankings', 'NAAC A++', 'UGC Entitled', 'MAHE', 'MUJ'],
      authorId: 'auth-editorial',
      authorName: 'Online Manipal Editorial Desk',
      authorRole: 'Admissions & Accreditation Research Team',
      authorBio: authors[2].bio,
      featuredImage: '/src/assets/images/campus_manipal_modern_1795718035391.jpg',
      featuredImageAlt: 'Top-ranked Manipal Academy of Higher Education university campus buildings',
      featuredImageTitle: 'NIRF Ranked Manipal University Campus',
      metaTitle: 'What are NIRF Rankings? Complete Guide for Online Degree Students',
      metaDescription:
        'Understand how NIRF rankings evaluate Indian universities across teaching, research, and placements before choosing an online degree.',
      focusKeyword: 'NIRF rankings',
      canonicalUrl: '',
      robots: 'index,follow',
      ogTitle: 'What are NIRF Rankings? | Online Manipal',
      ogDescription:
        'Learn how the Ministry of Education NIRF parameters validate degree credibility for online MBA, MCA, BBA, and BCA learners.',
      ogImage: '/src/assets/images/campus_manipal_modern_1795718035391.jpg',
      faqs: [
        {
          id: 'faq-nirf-1',
          question: 'Are UGC-entitled online degrees from NIRF-ranked universities valid for government jobs?',
          answer:
            'Yes. Per UGC Regulations, online degrees from UGC-entitled universities carry equal recognition to conventional on-campus degrees.',
        },
        {
          id: 'faq-nirf-2',
          question: 'What is MAHE’s NIRF rank among Indian universities?',
          answer:
            'Manipal Academy of Higher Education (MAHE) is ranked among the top universities in India (NIRF Rank 3 amongst universities) and holds NAAC A++ accreditation.',
        },
      ],
      ctaEnabled: true,
      ctaHeading: 'Earn a Degree from Top-Ranked Manipal Universities',
      ctaDescription: 'Explore NAAC A+ / A++ accredited online programs across MAHE, MUJ, and SMU.',
      ctaButtonText: 'Apply Now',
      inlineFormEnabled: true,
      publishedAt: '2026-11-25T08:45:00.000Z',
      scheduledAt: null,
      createdAt: '2026-11-25T08:00:00.000Z',
      updatedAt: '2026-11-25T08:45:00.000Z',
    },
    {
      id: 'blog-marketing-analytics',
      websiteId: 'manipal',
      title: 'Marketing Analytics: Complete Guide to Attribution, Cohort Retention & ROI',
      slug: 'marketing-analytics-guide-attribution-cohort-retention-roi',
      excerpt:
        'Why modern brand managers combine SQL cohort queries and multi-touch attribution with creative storytelling to optimize acquisition spend.',
      contentHtml: `
        <p>Modern growth teams are accountable for measurable pipeline contribution rather than vanity impressions. Mastering <strong>marketing analytics</strong>—from multi-touch attribution to cohort payback curves—is now essential for digital marketers, product managers, and MBA graduates.</p>
        <h2>Core Pillars of Modern Marketing Analytics</h2>
        <p>Effective marketing measurement answers three questions: which channels bring high-intent users, how long those cohorts retain, and what customer acquisition cost (CAC) sustains healthy lifetime value (LTV).</p>
        <h3>Multi-Touch Attribution vs. Incrementality Testing</h3>
        <p>First-touch and last-touch models oversimplify B2B and education funnels where buyers interact across search, social, webinars, and counsellor callbacks. Combining algorithmic attribution with geo-holdout experiments reveals true incremental lift.</p>
        <h3>Cohort Retention &amp; Payback Horizons</h3>
        <p>Tracking week-by-week or month-by-month retention curves exposes whether paid campaigns attract durable customers or short-lived discount hunters.</p>
        <h2>Building Job-Ready Analytics Skills Online</h2>
        <p>Through specialization tracks in <a href="/#courses">Online MBA in Analytics &amp; Data Science</a> and <a href="/#courses">MSc in Data Science</a>, Online Manipal learners work with SQL, Python, Power BI, and real campaign attribution datasets.</p>
      `.trim(),
      status: 'published',
      categoryId: 'cat-marketing',
      categoryName: 'Marketing & Analytics',
      categorySlug: 'marketing-analytics',
      tags: ['Marketing Analytics', 'Attribution', 'MSc Data Science', 'MBA Analytics'],
      authorId: 'auth-rohan',
      authorName: 'Dr. Rohan Kulkarni',
      authorRole: 'Academic Advisor · Management & AI Systems',
      authorBio: authors[0].bio,
      featuredImage: '/src/assets/images/course_mca_coding_1795718034139.jpg',
      featuredImageAlt: 'Analyst working on marketing attribution metrics and data visualizations',
      featuredImageTitle: 'Marketing Analytics Attribution Guide',
      metaTitle: 'Marketing Analytics Guide: Attribution, Cohort Retention & ROI',
      metaDescription:
        'Master marketing analytics with practical guides on multi-touch attribution, LTV/CAC ratios, and cohort retention from Online Manipal.',
      focusKeyword: 'marketing analytics',
      canonicalUrl: '',
      robots: 'index,follow',
      ogTitle: 'Marketing Analytics Complete Guide | Online Manipal',
      ogDescription:
        'Learn how marketing leaders measure attribution, cohort retention, and ROAS.',
      ogImage: '/src/assets/images/course_mca_coding_1795718034139.jpg',
      faqs: [
        {
          id: 'faq-ma-1',
          question: 'Which Manipal online courses teach marketing analytics?',
          answer:
            'Online MBA (Analytics & Data Science / Marketing), PGCP in Business Analytics (MAHE), and MSc in Data Science all cover quantitative analytics.',
        },
      ],
      ctaEnabled: true,
      ctaHeading: 'Build High-Growth Analytics Skills',
      ctaDescription: 'Download curriculum & fee details for MAHE and MUJ analytics degrees.',
      ctaButtonText: 'Apply Now',
      inlineFormEnabled: true,
      publishedAt: '2026-11-24T09:15:00.000Z',
      scheduledAt: null,
      createdAt: '2026-11-24T09:00:00.000Z',
      updatedAt: '2026-11-24T09:15:00.000Z',
    },
  ];

  const settings: CmsSettings = {
    websiteId: 'manipal',
    universityName: 'Online Manipal',
    universitySlug: 'online-manipal',
    siteTagline: 'UGC-Entitled Online Degrees from MAHE, Manipal University Jaipur & Sikkim Manipal University',
    defaultCanonicalBase: 'https://manipaladmission.online',
    defaultOgImage: '/src/assets/images/campus_manipal_modern_1795718035391.jpg',
    defaultAuthorId: 'auth-editorial',
    counsellorPhone: '+91 63886 03391',
    counsellorEmail: 'khushbooshingh50@gmail.com',
    defaultBlogCtaHeading: 'Take the Next Step with Online Manipal',
    defaultBlogCtaDescription:
      'Get personalized counselling on UGC-entitled MBA, MCA, MSc, BBA, BCA & BCom degrees, scholarships up to 30%, and zero-cost EMI.',
    defaultBlogCtaButton: 'Apply Now',
    updatedAt: created,
  };

  return {
    admins: [buildLockedOwnerAdmin()],
    sessions: [],
    categories,
    authors,
    media,
    blogs,
    settings,
    deletedBlogIds: [],
    deletedBlogSlugs: [],
    deletedMediaIds: [],
    seedInitialized: false,
  };
}

let cachedDb: CmsDatabase | null = null;

function sanitizeTombstoneList(list: unknown, lower = false): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const val = lower ? item.trim().toLowerCase() : item.trim();
    if (!val || seen.has(val)) continue;
    seen.add(val);
    out.push(val);
  }
  return out.slice(-500);
}

export function readDb(): CmsDatabase {
  if (cachedDb) {
    ensureLockedOwnerAdmin(cachedDb);
    return cachedDb;
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialSeed();
    writeDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<CmsDatabase>;
    const seed = createInitialSeed();
    const deletedBlogIds = sanitizeTombstoneList(parsed.deletedBlogIds);
    const deletedBlogSlugs = sanitizeTombstoneList(parsed.deletedBlogSlugs, true);
    const deletedMediaIds = sanitizeTombstoneList(parsed.deletedMediaIds);
    const deletedIdSet = new Set(deletedBlogIds);
    const deletedSlugSet = new Set(deletedBlogSlugs);
    const deletedMediaSet = new Set(deletedMediaIds);

    const rawBlogs = Array.isArray(parsed.blogs) ? parsed.blogs : seed.blogs;
    const rawMedia = Array.isArray(parsed.media) ? parsed.media : seed.media;

    const safeDb: CmsDatabase = {
      admins: Array.isArray(parsed.admins) ? parsed.admins : seed.admins,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : seed.categories,
      authors:
        Array.isArray(parsed.authors) && parsed.authors.length > 0 ? parsed.authors : seed.authors,
      media: rawMedia.filter((m) => !deletedMediaSet.has(m.id)),
      blogs: rawBlogs.filter(
        (b) => !deletedIdSet.has(b.id) && !deletedSlugSet.has(String(b.slug || '').toLowerCase())
      ),
      settings:
        parsed.settings && typeof parsed.settings === 'object'
          ? { ...seed.settings, ...parsed.settings }
          : seed.settings,
      deletedBlogIds,
      deletedBlogSlugs,
      deletedMediaIds,
      seedInitialized: Boolean(parsed.seedInitialized),
    };
    cachedDb = safeDb;
    ensureLockedOwnerAdmin(safeDb);
    return safeDb;
  } catch (err) {
    console.warn('CMS store JSON unreadable; reinitializing safe baseline:', err);
    const fallback = createInitialSeed();
    writeDb(fallback);
    return fallback;
  }
}

export function writeDb(db: CmsDatabase): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
  cachedDb = db;
}

export function promoteDueScheduledBlogs(db: CmsDatabase): boolean {
  const now = Date.now();
  let changed = false;
  for (const blog of db.blogs) {
    if (blog.status === 'scheduled' && blog.scheduledAt) {
      const schedMs = new Date(blog.scheduledAt).getTime();
      if (!Number.isNaN(schedMs) && schedMs <= now) {
        blog.status = 'published';
        blog.publishedAt = blog.scheduledAt;
        blog.robots = 'index,follow';
        blog.updatedAt = nowIso();
        changed = true;
      }
    }
  }
  if (changed) {
    writeDb(db);
  }
  return changed;
}

export function hashPassword(password: string, saltHex?: string): { hash: string; salt: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, salt: string, expectedHashHex: string): boolean {
  const { hash } = hashPassword(password, salt);
  const bufA = Buffer.from(hash, 'hex');
  const bufB = Buffer.from(expectedHashHex, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function toPublicAdmin(user: AdminUserRecord): AdminUserPublic {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as AdminRole,
    createdAt: user.createdAt,
  };
}
