import { asc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { announcements, courses, mcqs, mcqOptions } from './schema.ts';

const DEMO_COURSE_TRACKS = [
  {
    slug: 'health-assistant-general-medicine',
    code: 'HA-GM',
    titleEn: 'Health Assistant / General Medicine',
    titleNe: 'हेल्थ असिस्टेन्ट / सामान्य चिकित्सा',
    trackCategory: 'Health Assistant (HA)',
    overviewEn:
      'Sample track structure aligned to clinical medicine, community health, anatomy, pharmacology, and HA licensing preparation.',
    overviewNe:
      'क्लिनिकल मेडिसिन, सामुदायिक स्वास्थ्य, एनाटोमी, फार्माकोलोजी र HA परीक्षा तयारीका लागि नमूना पाठ्यक्रम संरचना।',
    coverImageUrl: '/src/assets/images/track_clinical_anatomy_1796275872106.jpg',
    sortOrder: 1,
    isDemo: true,
  },
  {
    slug: 'nursing-pcl-bn',
    code: 'NURS',
    titleEn: 'Nursing (PCL / B.Sc. / BN)',
    titleNe: 'नर्सिङ (PCL / B.Sc. / BN)',
    trackCategory: 'Nursing',
    overviewEn:
      'Sample nursing foundations covering Medical-Surgical Nursing, Midwifery, Pediatric Nursing, and Nepal Nursing Council exam prep.',
    overviewNe:
      'मेडिकल-सर्जिकल नर्सिङ, मिडवाइफरी, बाल स्वास्थ्य र नेपाल नर्सिङ काउन्सिल परीक्षा तयारीका नमूना विषयहरू।',
    coverImageUrl: '/src/assets/images/hero_medical_study_1796275871334.jpg',
    sortOrder: 2,
    isDemo: true,
  },
  {
    slug: 'lab-assistant-mlt',
    code: 'LAB',
    titleEn: 'Lab Assistant / Medical Lab Technology',
    titleNe: 'ल्याब असिस्टेन्ट / मेडिकल ल्याब टेक्नोलोजी',
    trackCategory: 'Lab Assistant',
    overviewEn:
      'Sample diagnostic laboratory modules covering Hematology, Microbiology, Clinical Biochemistry, and Histopathology.',
    overviewNe:
      'हेमाटोलोजी, माइक्रोबायोलोजी, क्लिनिकल बायोकेमिस्ट्री र हिस्टोप्याथोलोजी समेट्ने नमूना प्रयोगशाला सामग्री।',
    coverImageUrl: '/src/assets/images/track_pharmacology_lab_1796275872354.jpg',
    sortOrder: 3,
    isDemo: true,
  },
  {
    slug: 'pharmacy-diploma-bpharm',
    code: 'PHARM',
    titleEn: 'Pharmacy (Diploma / B.Pharm)',
    titleNe: 'फार्मेसी (डिप्लोमा / बी.फार्म)',
    trackCategory: 'Pharmacy',
    overviewEn:
      'Sample pharmaceutical sciences covering Pharmacology, Pharmaceutics, Pharmacognosy, and Nepal Pharmacy Council exam practice.',
    overviewNe:
      'फार्माकोलोजी, फार्मास्युटिक्स, फार्माकोग्नोसी र नेपाल फार्मेसी काउन्सिल परीक्षा तयारीका नमूना सामग्री।',
    coverImageUrl: '/src/assets/images/track_pharmacology_lab_1796275872354.jpg',
    sortOrder: 4,
    isDemo: true,
  },
  {
    slug: 'mbbs-clinical-basic-sciences',
    code: 'MBBS',
    titleEn: 'MBBS (Basic & Clinical Sciences)',
    titleNe: 'MBBS (आधारभूत तथा क्लिनिकल विज्ञान)',
    trackCategory: 'MBBS',
    overviewEn:
      'Sample undergraduate medical track covering Anatomy, Physiology, Biochemistry, Pathology, Medicine, and Surgery.',
    overviewNe:
      'एनाटोमी, फिजियोलोजी, बायोकेमिस्ट्री, प्याथोलोजी, मेडिसिन र सर्जरी समेट्ने नमूना MBBS अध्ययन ट्र्याक।',
    coverImageUrl: '/src/assets/images/track_clinical_anatomy_1796275872106.jpg',
    sortOrder: 5,
    isDemo: true,
  },
  {
    slug: 'bds-dental-sciences',
    code: 'BDS',
    titleEn: 'BDS / Dental Sciences',
    titleNe: 'BDS / दन्त चिकित्सा विज्ञान',
    trackCategory: 'BDS / Dental',
    overviewEn:
      'Sample dental education track covering Dental Anatomy, Oral Pathology, Prosthodontics, and Endodontics.',
    overviewNe:
      'डेन्टल एनाटोमी, ओरल प्याथोलोजी, प्रोस्थोडोन्टिक्स र एन्डोडोन्टिक्स समेट्ने नमूना दन्त चिकित्सा ट्र्याक।',
    coverImageUrl: '/src/assets/images/hero_medical_study_1796275871334.jpg',
    sortOrder: 6,
    isDemo: true,
  },
  {
    slug: 'public-health-bph',
    code: 'BPH',
    titleEn: 'Public Health (BPH / MPH)',
    titleNe: 'जनस्वास्थ्य (BPH / MPH)',
    trackCategory: 'Public Health',
    overviewEn:
      'Sample public health modules covering Epidemiology, Biostatistics, Nepal Health System, and Health Promotion.',
    overviewNe:
      'इपिडिमियोलोजी, बायोस्ट्याटिस्टिक्स, नेपाल स्वास्थ्य प्रणाली र स्वास्थ्य प्रवर्द्धन सम्बन्धी नमूना सामग्री।',
    coverImageUrl: '/src/assets/images/hero_medical_study_1796275871334.jpg',
    sortOrder: 7,
    isDemo: true,
  },
  {
    slug: 'ophthalmology-optometry',
    code: 'OPHTH',
    titleEn: 'Ophthalmology / Ophthalmic Assistant',
    titleNe: 'नेत्र विज्ञान / अप्थाल्मिक असिस्टेन्ट',
    trackCategory: 'Ophthalmology',
    overviewEn:
      'Sample ocular anatomy, refraction, community eye care, and ophthalmic clinical diagnostics.',
    overviewNe:
      'आँखाको एनाटोमी, रिफ्र्याक्सन, सामुदायिक आँखा हेरचाह र क्लिनिकल निदान सम्बन्धी नमूना ट्र्याक।',
    coverImageUrl: '/src/assets/images/track_clinical_anatomy_1796275872106.jpg',
    sortOrder: 8,
    isDemo: true,
  },
  {
    slug: 'ctevt-exam-preparation',
    code: 'CTEVT',
    titleEn: 'CTEVT Examination Preparation',
    titleNe: 'CTEVT परीक्षा तयारी',
    trackCategory: 'CTEVT',
    overviewEn:
      'Sample exam-focused revision track structured for CTEVT PCL Nursing, HA, Pharmacy, and Lab diploma assessments.',
    overviewNe:
      'CTEVT अन्तर्गत PCL नर्सिङ, HA, फार्मेसी र ल्याब डिप्लोमा परीक्षाको तयारीका लागि नमूना अभ्यास ट्र्याक।',
    coverImageUrl: '/src/assets/images/hero_medical_study_1796275871334.jpg',
    sortOrder: 9,
    isDemo: true,
  },
  {
    slug: 'health-loksewa-preparation',
    code: 'LOKSEWA',
    titleEn: 'Health Loksewa Preparation',
    titleNe: 'स्वास्थ्य लोकसेवा तयारी',
    trackCategory: 'Health Loksewa',
    overviewEn:
      'Sample Loksewa preparation covering AHW, ANM, HA, Staff Nurse, and Pharmacy Officer syllabus patterns.',
    overviewNe:
      'AHW, ANM, HA, स्टाफ नर्स र फार्मेसी अधिकृत स्वास्थ्य लोकसेवा परीक्षाको नमूना तयारी ट्र्याक।',
    coverImageUrl: '/src/assets/images/track_pharmacology_lab_1796275872354.jpg',
    sortOrder: 10,
    isDemo: true,
  },
  {
    slug: 'cee-medical-entrance-preparation',
    code: 'CEE',
    titleEn: 'CEE Preparation (MEC Common Entrance)',
    titleNe: 'CEE तयारी (MEC प्रवेश परीक्षा)',
    trackCategory: 'CEE Preparation',
    overviewEn:
      'Sample Medical Education Commission CEE preparation covering Biology, Chemistry, Physics, and MAT.',
    overviewNe:
      'चिकित्सा शिक्षा आयोग (MEC) CEE प्रवेश परीक्षाका लागि जीवविज्ञान, रसायनशास्त्र, भौतिकशास्त्र र MAT नमूना ट्र्याक।',
    coverImageUrl: '/src/assets/images/track_clinical_anatomy_1796275872106.jpg',
    sortOrder: 11,
    isDemo: true,
  },
];

export async function ensureDemoCatalogSeeded() {
  try {
    const existing = await db.select({ id: courses.id }).from(courses).limit(1);
    if (existing.length === 0) {
      await db.insert(courses).values(
        DEMO_COURSE_TRACKS.map((track) => ({
          ...track,
          status: 'published',
          isPremium: false,
        }))
      );
    }

    const existingMcqs = await db.select({ id: mcqs.id }).from(mcqs).limit(1);
    if (existingMcqs.length === 0) {
      const insertedMcq = await db
        .insert(mcqs)
        .values({
          questionEn:
            'Which vitamin deficiency is most classically associated with Wernicke encephalopathy in chronic malnutrition or alcoholism?',
          questionNe:
            'दीर्घकालीन कुपोषण वा मद्यपानमा वर्निक इन्सेफ्यालोप्याथी (Wernicke encephalopathy) कुन भिटामिनको कमीसँग सम्बन्धित छ?',
          explanationEn:
            'Thiamine (Vitamin B1) is an essential cofactor for pyruvate dehydrogenase and alpha-ketoglutarate dehydrogenase. Deficiency impairs cerebral glucose metabolism, leading to the classic triad of confusion, ataxia, and ophthalmoplegia.',
          explanationNe:
            'थायामिन (भिटामिन B1) मस्तिष्कमा ग्लुकोज मेटाबोलिज्मका लागि अत्यावश्यक को-फ्याक्टर हो। यसको कमीले भ्रम, एट्याक्सिया र अप्थाल्मोप्लेजिया जस्ता लक्षणहरू देखा पर्छन्।',
          difficulty: 'medium',
          examTrackTag: 'Health Loksewa / HA / MBBS',
          sourceReference: 'Standard Medical Biochemistry & WHO Clinical Guidelines (Sample)',
          isDemo: true,
          isFreeSample: true,
        })
        .returning();

      if (insertedMcq[0]) {
        await db.insert(mcqOptions).values([
          {
            mcqId: insertedMcq[0].id,
            optionLabel: 'A',
            optionTextEn: 'Thiamine (Vitamin B1)',
            optionTextNe: 'थायामिन (भिटामिन B1)',
            isCorrect: true,
          },
          {
            mcqId: insertedMcq[0].id,
            optionLabel: 'B',
            optionTextEn: 'Riboflavin (Vitamin B2)',
            optionTextNe: 'राइबोफ्लाभिन (भिटामिन B2)',
            isCorrect: false,
          },
          {
            mcqId: insertedMcq[0].id,
            optionLabel: 'C',
            optionTextEn: 'Pyridoxine (Vitamin B6)',
            optionTextNe: 'पाइरिडोक्सिन (भिटामिन B6)',
            isCorrect: false,
          },
          {
            mcqId: insertedMcq[0].id,
            optionLabel: 'D',
            optionTextEn: 'Cobalamin (Vitamin B12)',
            optionTextNe: 'कोबालामिन (भिटामिन B12)',
            isCorrect: false,
          },
        ]);
      }
    }

    const existingAnnouncements = await db
      .select({ id: announcements.id })
      .from(announcements)
      .limit(1);
    if (existingAnnouncements.length === 0) {
      await db.insert(announcements).values({
        titleEn: 'MedDoseOfficial Stage 1 Foundation Live (Sample Notice)',
        titleNe: 'MedDoseOfficial चरण १ फाउन्डेसन लाइभ (नमूना सूचना)',
        bodyEn:
          'Student accounts, onboarding personalization, and public learning tracks are active. Official course notes and full mock examinations will be published progressively.',
        bodyNe:
          'विद्यार्थी खाता, अनबोर्डिङ र सार्वजनिक अध्ययन ट्र्याकहरू सक्रिय छन्। आधिकारिक नोट्स र पूर्ण नमुना परीक्षाहरू क्रमशः प्रकाशित गरिनेछन्।',
        isPublished: true,
        isDemo: true,
      });
    }
  } catch (error) {
    console.error('Database query failed in ensureDemoCatalogSeeded:', error);
    throw new Error('Failed to load course catalog.', { cause: error });
  }
}

export async function getPublicCatalog() {
  try {
    await ensureDemoCatalogSeeded();
    const courseRows = await db
      .select()
      .from(courses)
      .where(eq(courses.status, 'published'))
      .orderBy(asc(courses.sortOrder));

    const sampleMcqRows = await db
      .select()
      .from(mcqs)
      .where(eq(mcqs.isFreeSample, true))
      .limit(3);

    const sampleMcqsWithOptions = await Promise.all(
      sampleMcqRows.map(async (q) => {
        const options = await db
          .select()
          .from(mcqOptions)
          .where(eq(mcqOptions.mcqId, q.id));
        return { ...q, options };
      })
    );

    const noticeRows = await db
      .select()
      .from(announcements)
      .where(eq(announcements.isPublished, true))
      .limit(5);

    return {
      courses: courseRows,
      sampleMcqs: sampleMcqsWithOptions,
      announcements: noticeRows,
    };
  } catch (error) {
    console.error('Database query failed in getPublicCatalog:', error);
    throw new Error('Unable to load public courses right now.', { cause: error });
  }
}
