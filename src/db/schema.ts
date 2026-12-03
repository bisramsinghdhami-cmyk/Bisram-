import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Users & RBAC
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  phone: text('phone'),
  role: text('role').notNull().default('STUDENT'), // SUPER_ADMIN | ADMIN | CONTENT_MANAGER | TEACHER | MODERATOR | STUDENT
  authProvider: text('auth_provider').notNull().default('google'),
  isActive: boolean('is_active').notNull().default(true),
  onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
  consentAccepted: boolean('consent_accepted').notNull().default(false),
  consentAcceptedAt: timestamp('consent_accepted_at'),
  lastLoginAt: timestamp('last_login_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const rolesPermissions = pgTable(
  'roles_permissions',
  {
    id: serial('id').primaryKey(),
    role: text('role').notNull(),
    permission: text('permission').notNull(),
    description: text('description'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('role_perm_unique_idx').on(table.role, table.permission)]
);

// 2. Student Profiles (Onboarding & Personalization)
export const studentProfiles = pgTable('student_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  fullName: text('full_name').notNull(),
  photoUrl: text('photo_url'),
  contactEmailOrPhone: text('contact_email_or_phone'),
  programTrack: text('program_track').notNull(), // HA | Nursing | Lab Assistant | Pharmacy | MBBS | BDS | Public Health | Ophthalmology | CTEVT | Health Loksewa | CEE | Other
  college: text('college').notNull(),
  academicYear: text('academic_year').notNull(),
  semesterOrYear: text('semester_or_year').notNull(),
  targetExam: text('target_exam').notNull(),
  preferredLanguage: text('preferred_language').notNull().default('en'), // 'en' | 'ne'
  dailyStudyGoalMinutes: integer('daily_study_goal_minutes').notNull().default(60),
  weakSubjects: jsonb('weak_subjects').$type<string[]>().notNull().default([]),
  referralCode: text('referral_code').unique(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. Course Hierarchy: Course -> Subject -> Chapter -> Topic -> Study Materials
export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  code: text('code').notNull(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  trackCategory: text('track_category').notNull(),
  overviewEn: text('overview_en').notNull(),
  overviewNe: text('overview_ne').notNull(),
  coverImageUrl: text('cover_image_url'),
  status: text('status').notNull().default('published'), // draft | published | archived
  isDemo: boolean('is_demo').notNull().default(true),
  isPremium: boolean('is_premium').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdByUserId: integer('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const subjects = pgTable('subjects', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id')
    .references(() => courses.id, { onDelete: 'cascade' })
    .notNull(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  description: text('description'),
  sortOrder: integer('sort_order').notNull().default(0),
  isDemo: boolean('is_demo').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const chapters = pgTable('chapters', {
  id: serial('id').primaryKey(),
  subjectId: integer('subject_id')
    .references(() => subjects.id, { onDelete: 'cascade' })
    .notNull(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  summaryEn: text('summary_en'),
  sortOrder: integer('sort_order').notNull().default(0),
  isDemo: boolean('is_demo').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const topics = pgTable('topics', {
  id: serial('id').primaryKey(),
  chapterId: integer('chapter_id')
    .references(() => chapters.id, { onDelete: 'cascade' })
    .notNull(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne').notNull(),
  estimatedMinutes: integer('estimated_minutes').notNull().default(15),
  isFreePreview: boolean('is_free_preview').notNull().default(true),
  isDemo: boolean('is_demo').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const uploadedFiles = pgTable('uploaded_files', {
  id: serial('id').primaryKey(),
  filename: text('filename').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  base64Data: text('base64_data').notNull(),
  uploadedByLabel: text('uploaded_by_label'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studyMaterials = pgTable('study_materials', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id').references(() => courses.id, { onDelete: 'cascade' }),
  subjectId: integer('subject_id').references(() => subjects.id, { onDelete: 'cascade' }),
  chapterId: integer('chapter_id').references(() => chapters.id, { onDelete: 'cascade' }),
  topicId: integer('topic_id').references(() => topics.id, { onDelete: 'cascade' }),
  materialType: text('material_type').notNull(), // note | pdf | video | audio | flashcard | mnemonic | illustration | diagram | clinical_case | drug_card | procedure_guide | viva | revision_sheet
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne'),
  contentMarkdown: text('content_markdown'),
  resourceUrl: text('resource_url'),
  uploadedFileId: integer('uploaded_file_id').references(() => uploadedFiles.id, { onDelete: 'set null' }),
  durationSeconds: integer('duration_seconds'),
  isDownloadable: boolean('is_downloadable').notNull().default(false),
  isPremium: boolean('is_premium').notNull().default(false),
  isDemo: boolean('is_demo').notNull().default(false),
  sourceReference: text('source_reference'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4. Enrolments & Learning Progress
export const enrolments = pgTable(
  'enrolments',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    courseId: integer('course_id')
      .references(() => courses.id, { onDelete: 'cascade' })
      .notNull(),
    status: text('status').notNull().default('active'), // active | completed | paused
    enrolledAt: timestamp('enrolled_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('enrolment_user_course_idx').on(table.userId, table.courseId)]
);

export const learningProgress = pgTable(
  'learning_progress',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    topicId: integer('topic_id')
      .references(() => topics.id, { onDelete: 'cascade' })
      .notNull(),
    status: text('status').notNull().default('started'), // started | completed
    studySeconds: integer('study_seconds').notNull().default(0),
    lastAccessedAt: timestamp('last_accessed_at').defaultNow().notNull(),
    completedAt: timestamp('completed_at'),
  },
  (table) => [uniqueIndex('progress_user_topic_idx').on(table.userId, table.topicId)]
);

export const bookmarks = pgTable(
  'bookmarks',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    entityType: text('entity_type').notNull(), // topic | material | mcq | course
    entityId: integer('entity_id').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('bookmark_user_entity_idx').on(table.userId, table.entityType, table.entityId)]
);

// 5. MCQs & Examinations
export const mcqs = pgTable('mcqs', {
  id: serial('id').primaryKey(),
  subjectId: integer('subject_id').references(() => subjects.id, { onDelete: 'set null' }),
  topicId: integer('topic_id').references(() => topics.id, { onDelete: 'set null' }),
  questionEn: text('question_en').notNull(),
  questionNe: text('question_ne'),
  explanationEn: text('explanation_en').notNull(),
  explanationNe: text('explanation_ne'),
  difficulty: text('difficulty').notNull().default('medium'), // easy | medium | hard
  examTrackTag: text('exam_track_tag'),
  sourceReference: text('source_reference'),
  isPreviousYear: boolean('is_previous_year').notNull().default(false),
  previousYearLabel: text('previous_year_label'),
  isDemo: boolean('is_demo').notNull().default(true),
  isFreeSample: boolean('is_free_sample').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mcqOptions = pgTable('mcq_options', {
  id: serial('id').primaryKey(),
  mcqId: integer('mcq_id')
    .references(() => mcqs.id, { onDelete: 'cascade' })
    .notNull(),
  optionLabel: text('option_label').notNull(), // A | B | C | D
  optionTextEn: text('option_text_en').notNull(),
  optionTextNe: text('option_text_ne'),
  isCorrect: boolean('is_correct').notNull().default(false),
});

export const examPapers = pgTable('exam_papers', {
  id: serial('id').primaryKey(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne'),
  examTrack: text('exam_track').notNull(), // CTEVT | HA Loksewa | Nursing | Pharmacy | Lab Assistant | CEE | MBBS | Other
  examType: text('exam_type').notNull(), // mock | subject | previous_year | custom | scheduled
  durationMinutes: integer('duration_minutes').notNull().default(60),
  totalQuestions: integer('total_questions').notNull().default(0),
  negativeMarkingRatio: numeric('negative_marking_ratio', { precision: 4, scale: 2 }).notNull().default('0.00'),
  scheduledAt: timestamp('scheduled_at'),
  isPremium: boolean('is_premium').notNull().default(false),
  isPublished: boolean('is_published').notNull().default(false),
  isDemo: boolean('is_demo').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const examAttempts = pgTable('exam_attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  examPaperId: integer('exam_paper_id')
    .references(() => examPapers.id, { onDelete: 'cascade' })
    .notNull(),
  status: text('status').notNull().default('in_progress'), // in_progress | submitted
  score: numeric('score', { precision: 6, scale: 2 }),
  correctCount: integer('correct_count').notNull().default(0),
  wrongCount: integer('wrong_count').notNull().default(0),
  skippedCount: integer('skipped_count').notNull().default(0),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  submittedAt: timestamp('submitted_at'),
});

export const attemptAnswers = pgTable('attempt_answers', {
  id: serial('id').primaryKey(),
  attemptId: integer('attempt_id')
    .references(() => examAttempts.id, { onDelete: 'cascade' })
    .notNull(),
  mcqId: integer('mcq_id')
    .references(() => mcqs.id, { onDelete: 'cascade' })
    .notNull(),
  selectedOptionId: integer('selected_option_id').references(() => mcqOptions.id, { onDelete: 'set null' }),
  isCorrect: boolean('is_correct'),
  answeredAt: timestamp('answered_at').defaultNow().notNull(),
});

// 6. MedDose AI Conversations
export const aiConversations = pgTable('ai_conversations', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  mode: text('mode').notNull().default('explain'), // explain | mnemonic | mcq | summarize | viva | terminology | clinical_case | revision
  language: text('language').notNull().default('en'),
  prompt: text('prompt').notNull(),
  response: text('response').notNull(),
  referencesJson: jsonb('references_json').$type<string[]>().notNull().default([]),
  reviewStatus: text('review_status').notNull().default('pending'), // pending | approved | edited | rejected
  editedResponse: text('edited_response'),
  reviewNotes: text('review_notes'),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 7. Subscriptions, Plans, Payments, Certificates, Referrals
export const subscriptionPlans = pgTable('subscription_plans', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  nameEn: text('name_en').notNull(),
  planType: text('plan_type').notNull(), // monthly | yearly | course_specific
  priceNpr: numeric('price_npr', { precision: 10, scale: 2 }).notNull(),
  discountPercent: integer('discount_percent').notNull().default(0),
  promoCode: text('promo_code'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const adminCredentials = pgTable('admin_credentials', {
  id: serial('id').primaryKey(),
  passwordHash: text('password_hash').notNull(),
  claimedByEmail: text('claimed_by_email'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const subscriptions = pgTable('subscriptions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  planType: text('plan_type').notNull(), // free | monthly | yearly | course_specific
  courseId: integer('course_id').references(() => courses.id, { onDelete: 'set null' }),
  status: text('status').notNull().default('active'), // active | expired | cancelled | pending
  startsAt: timestamp('starts_at').defaultNow().notNull(),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  subscriptionId: integer('subscription_id').references(() => subscriptions.id, { onDelete: 'set null' }),
  provider: text('provider').notNull(), // esewa | khalti | bank_transfer | card
  amountNpr: numeric('amount_npr', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').notNull().default('NPR'),
  transactionRef: text('transaction_ref').notNull().unique(),
  status: text('status').notNull().default('pending'), // pending | verified | failed | refunded
  verifiedByUserId: integer('verified_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  verifiedAt: timestamp('verified_at'),
  metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const certificates = pgTable('certificates', {
  id: serial('id').primaryKey(),
  certificateUid: text('certificate_uid').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  courseId: integer('course_id').references(() => courses.id, { onDelete: 'set null' }),
  certificateType: text('certificate_type').notNull(), // completion | achievement
  title: text('title').notNull(),
  details: text('details').notNull(),
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
});

export const referrals = pgTable('referrals', {
  id: serial('id').primaryKey(),
  referrerUserId: integer('referrer_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  referredUserId: integer('referred_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  referralCodeUsed: text('referral_code_used').notNull(),
  rewardStatus: text('reward_status').notNull().default('pending'), // pending | granted | rejected
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 8. Notifications, Announcements, Community, Moderation & Logs
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  category: text('category').notNull(), // daily_quiz | new_note | new_mcq | mock_exam | announcement | reminder | streak | community | offer | subscription
  title: text('title').notNull(),
  body: text('body').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const announcements = pgTable('announcements', {
  id: serial('id').primaryKey(),
  titleEn: text('title_en').notNull(),
  titleNe: text('title_ne'),
  bodyEn: text('body_en').notNull(),
  bodyNe: text('body_ne'),
  targetTrack: text('target_track'),
  isPublished: boolean('is_published').notNull().default(true),
  isDemo: boolean('is_demo').notNull().default(true),
  publishedByUserId: integer('published_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const communityPosts = pgTable('community_posts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  subjectTag: text('subject_tag').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  likesCount: integer('likes_count').notNull().default(0),
  isFlagged: boolean('is_flagged').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const communityComments = pgTable('community_comments', {
  id: serial('id').primaryKey(),
  postId: integer('post_id')
    .references(() => communityPosts.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  body: text('body').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const reports = pgTable('reports', {
  id: serial('id').primaryKey(),
  reporterUserId: integer('reporter_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  targetType: text('target_type').notNull(), // post | comment | mcq | material
  targetId: integer('target_id').notNull(),
  reason: text('reason').notNull(),
  status: text('status').notNull().default('open'), // open | reviewed | resolved | dismissed
  reviewedByUserId: integer('reviewed_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const adminActivityLogs = pgTable('admin_activity_logs', {
  id: serial('id').primaryKey(),
  actorUserId: integer('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
  action: text('action').notNull(),
  targetEntity: text('target_entity').notNull(),
  targetId: text('target_id'),
  detailsJson: jsonb('details_json').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Drizzle Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(studentProfiles, {
    fields: [users.id],
    references: [studentProfiles.userId],
  }),
  enrolments: many(enrolments),
  progress: many(learningProgress),
  bookmarks: many(bookmarks),
  examAttempts: many(examAttempts),
  aiConversations: many(aiConversations),
  subscriptions: many(subscriptions),
  payments: many(payments),
  certificates: many(certificates),
  notifications: many(notifications),
  communityPosts: many(communityPosts),
}));

export const studentProfilesRelations = relations(studentProfiles, ({ one }) => ({
  user: one(users, {
    fields: [studentProfiles.userId],
    references: [users.id],
  }),
}));

export const coursesRelations = relations(courses, ({ many }) => ({
  subjects: many(subjects),
  enrolments: many(enrolments),
}));

export const subjectsRelations = relations(subjects, ({ one, many }) => ({
  course: one(courses, {
    fields: [subjects.courseId],
    references: [courses.id],
  }),
  chapters: many(chapters),
}));

export const chaptersRelations = relations(chapters, ({ one, many }) => ({
  subject: one(subjects, {
    fields: [chapters.subjectId],
    references: [subjects.id],
  }),
  topics: many(topics),
}));

export const topicsRelations = relations(topics, ({ one, many }) => ({
  chapter: one(chapters, {
    fields: [topics.chapterId],
    references: [chapters.id],
  }),
  materials: many(studyMaterials),
}));
