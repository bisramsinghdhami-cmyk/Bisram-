import { Language } from '../types/meddose.ts';

export const PROGRAM_TRACKS = [
  'Health Assistant (HA)',
  'Nursing',
  'Lab Assistant',
  'Pharmacy',
  'MBBS',
  'BDS / Dental',
  'Public Health',
  'Ophthalmology',
  'CTEVT Examination Preparation',
  'Health Loksewa Preparation',
  'CEE Preparation',
  'Other Medical Program',
];

export const TARGET_EXAMS = [
  'CTEVT Board Examination',
  'Health Loksewa (HA / AHW / ANM / Staff Nurse / Pharmacy)',
  'NHPC Licensing Examination',
  'Nepal Nursing Council (NNC) Licensing',
  'Nepal Pharmacy Council (NPC) Licensing',
  'MEC Common Entrance Examination (CEE)',
  'University / Institutional Semester Exam',
  'NMC Licensing / International Exam',
];

export const ACADEMIC_YEARS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  '5th Year / Internship',
  'Graduate / Exam Preparation',
];

export const COMMON_MEDICAL_SUBJECTS = [
  'Anatomy',
  'Physiology',
  'Biochemistry',
  'Pharmacology',
  'Pathology',
  'Microbiology',
  'Community Medicine / Public Health',
  'General Medicine',
  'Medical-Surgical Nursing',
  'Midwifery & Gynecology',
  'Pediatrics',
  'Hematology & Lab Diagnostics',
  'Ophthalmology',
  'Dental Sciences',
];

export const COPY: Record<
  Language,
  {
    brandName: string;
    tagline: string;
    philosophy: string;
    nav: {
      home: string;
      courses: string;
      exams: string;
      ai: string;
      saved: string;
      profile: string;
    };
    actions: {
      signIn: string;
      register: string;
      signOut: string;
      exploreCourses: string;
      editProfile: string;
      enrol: string;
      enrolled: string;
      saveProfile: string;
      cancel: string;
      privacyTerms: string;
      adminPanel: string;
    };
    hero: {
      headline: string;
      subhead: string;
      guestNotice: string;
    };
    dashboard: {
      welcomeTitle: string;
      welcomeSubtitle: string;
      welcomeBack: string;
      myCourses: string;
      continueLearning: string;
      dailyChallenge: string;
      announcements: string;
      studyGoal: string;
      targetExamLabel: string;
      noEnrolmentsNotice: string;
      demoLabel: string;
    };
    auth: {
      title: string;
      subtitle: string;
      googleButton: string;
      emailTab: string;
      phoneTab: string;
      signInMode: string;
      registerMode: string;
      forgotMode: string;
      emailLabel: string;
      passwordLabel: string;
      phoneLabel: string;
      otpLabel: string;
      sendOtp: string;
      verifyOtp: string;
      resetButton: string;
      guestHint: string;
    };
    onboarding: {
      title: string;
      editTitle: string;
      subtitle: string;
      fullName: string;
      photoLabel: string;
      uploadPhoto: string;
      contactLabel: string;
      programLabel: string;
      collegeLabel: string;
      academicYearLabel: string;
      semesterLabel: string;
      targetExamLabel: string;
      languageLabel: string;
      studyGoalLabel: string;
      weakSubjectsLabel: string;
      consentText: string;
    };
  }
> = {
  en: {
    brandName: 'MedDoseOfficial',
    tagline: 'Your Medical Study Partner.',
    philosophy: 'SIMPLE • SHORT • EASY TO REMEMBER • EXAM-FOCUSED',
    nav: {
      home: 'Home',
      courses: 'Courses',
      exams: 'Exams',
      ai: 'MedDose AI',
      saved: 'Saved',
      profile: 'Profile',
    },
    actions: {
      signIn: 'Sign In',
      register: 'Get Started',
      signOut: 'Sign Out',
      exploreCourses: 'Explore Courses',
      editProfile: 'Edit Profile',
      enrol: 'Enrol Free',
      enrolled: 'Enrolled',
      saveProfile: 'Save Profile',
      cancel: 'Cancel',
      privacyTerms: 'Privacy & Terms',
      adminPanel: 'Admin Console',
    },
    hero: {
      headline: 'Exam-focused medical education built for Nepal and beyond.',
      subhead:
        'Structured learning tracks for HA, Nursing, Lab Assistant, Pharmacy, MBBS, BDS, CTEVT, Health Loksewa, and CEE preparation.',
      guestNotice:
        'Guest access lets you browse public tracks and sample MCQs. Sign in to save progress, bookmarks, full exam attempts, and personalized AI study history.',
    },
    dashboard: {
      welcomeTitle: 'Welcome to MedDoseOfficial!',
      welcomeSubtitle: 'Your medical learning journey starts here.',
      welcomeBack: 'Welcome back',
      myCourses: 'My Courses',
      continueLearning: 'Continue Learning',
      dailyChallenge: 'Sample Daily MCQ',
      announcements: 'Announcements',
      studyGoal: 'Daily Goal',
      targetExamLabel: 'Target Exam',
      noEnrolmentsNotice: 'You have not enrolled in any course track yet.',
      demoLabel: 'DEMO',
    },
    auth: {
      title: 'Access your medical study workspace',
      subtitle: 'Sign in or create a student account to persist enrolments and exam progress.',
      googleButton: 'Continue with Google',
      emailTab: 'Email & Password',
      phoneTab: 'Phone & OTP',
      signInMode: 'Sign In',
      registerMode: 'Create Account',
      forgotMode: 'Reset Password',
      emailLabel: 'Email address',
      passwordLabel: 'Password (min 6 characters)',
      phoneLabel: 'Phone number (e.g. +97798XXXXXXXX)',
      otpLabel: '6-digit verification code',
      sendOtp: 'Send OTP Code',
      verifyOtp: 'Verify & Sign In',
      resetButton: 'Send Recovery Link',
      guestHint: 'Need to explore first? Close this window to browse public courses as a guest.',
    },
    onboarding: {
      title: 'Complete Your Student Profile',
      editTitle: 'Update Your Student Profile',
      subtitle: 'Your dashboard, recommended tracks, and language adapt to your saved profile.',
      fullName: 'Full Name',
      photoLabel: 'Profile Photo',
      uploadPhoto: 'Upload Photo',
      contactLabel: 'Email or Phone Number',
      programLabel: 'Course / Academic Program',
      collegeLabel: 'College / Institute',
      academicYearLabel: 'Academic Year',
      semesterLabel: 'Semester or Year Details',
      targetExamLabel: 'Target Examination',
      languageLabel: 'Preferred Language',
      studyGoalLabel: 'Daily Study Goal (minutes)',
      weakSubjectsLabel: 'Subjects Requiring Extra Focus',
      consentText:
        'I agree to the MedDoseOfficial Terms of Service and Privacy Policy, and understand that educational materials do not replace professional clinical judgment.',
    },
  },
  ne: {
    brandName: 'MedDoseOfficial',
    tagline: 'तपाईंको चिकित्सा अध्ययन साथी।',
    philosophy: 'सरल • छोटो • सम्झन सजिलो • परीक्षा-केन्द्रित',
    nav: {
      home: 'गृहपृष्ठ',
      courses: 'कोर्सहरू',
      exams: 'परीक्षा',
      ai: 'MedDose AI',
      saved: 'सुरक्षित',
      profile: 'प्रोफाइल',
    },
    actions: {
      signIn: 'साइन इन',
      register: 'सुरु गर्नुहोस्',
      signOut: 'लग आउट',
      exploreCourses: 'कोर्सहरू हेर्नुहोस्',
      editProfile: 'प्रोफाइल सच्याउनुहोस्',
      enrol: 'निःशुल्क भर्ना हुनुहोस्',
      enrolled: 'भर्ना भइसकेको',
      saveProfile: 'प्रोफाइल सुरक्षित गर्नुहोस्',
      cancel: 'रद्द गर्नुहोस्',
      privacyTerms: 'गोपनीयता र सर्तहरू',
      adminPanel: 'एडमिन कन्सोल',
    },
    hero: {
      headline: 'नेपाल र अन्तर्राष्ट्रिय चिकित्सा विद्यार्थीहरूका लागि परीक्षा-केन्द्रित अध्ययन।',
      subhead:
        'HA, नर्सिङ, ल्याब असिस्टेन्ट, फार्मेसी, MBBS, BDS, CTEVT, स्वास्थ्य लोकसेवा र CEE तयारीका लागि व्यवस्थित पाठ्यक्रम।',
      guestHint: '',
      guestNotice:
        'अतिथि प्रयोगकर्ताले सार्वजनिक कोर्स र नमुना प्रश्नहरू हेर्न सक्नुहुन्छ। अध्ययन प्रगति, बुकमार्क र परीक्षा नतिजा सुरक्षित गर्न साइन इन गर्नुहोस्।',
    } as any,
    dashboard: {
      welcomeTitle: 'MedDoseOfficial मा स्वागत छ!',
      welcomeSubtitle: 'तपाईंको चिकित्सा अध्ययन यात्रा यहाँबाट सुरु हुन्छ।',
      welcomeBack: 'पुनः स्वागत छ',
      myCourses: 'मेरा कोर्सहरू',
      continueLearning: 'अध्ययन जारी राख्नुहोस्',
      dailyChallenge: 'नमुना दैनिक MCQ',
      announcements: 'सूचनाहरू',
      studyGoal: 'दैनिक लक्ष्य',
      targetExamLabel: 'लक्षित परीक्षा',
      noEnrolmentsNotice: 'तपाईंले अहिलेसम्म कुनै पनि कोर्समा भर्ना गर्नुभएको छैन।',
      demoLabel: 'DEMO',
    },
    auth: {
      title: 'आफ्नो चिकित्सा अध्ययन खाता खोल्नुहोस्',
      subtitle: 'कोर्स भर्ना र सिकाइ प्रगति सुरक्षित गर्न साइन इन वा दर्ता गर्नुहोस्।',
      googleButton: 'Google बाट जारी राख्नुहोस्',
      emailTab: 'इमेल र पासवर्ड',
      phoneTab: 'फोन र OTP',
      signInMode: 'साइन इन',
      registerMode: 'नयाँ खाता',
      forgotMode: 'पासवर्ड रिसेट',
      emailLabel: 'इमेल ठेगाना',
      passwordLabel: 'पासवर्ड (कम्तिमा ६ अक्षर)',
      phoneLabel: 'फोन नम्बर (जस्तै +97798XXXXXXXX)',
      otpLabel: '६ अंकको OTP कोड',
      sendOtp: 'OTP पठाउनुहोस्',
      verifyOtp: 'प्रमाणित गरी साइन इन गर्नुहोस्',
      resetButton: 'रिकभरी लिङ्क पठाउनुहोस्',
      guestHint: 'पहिले हेर्न चाहनुहुन्छ? अतिथिको रूपमा सार्वजनिक कोर्स हेर्न यो बक्स बन्द गर्नुहोस्।',
    },
    onboarding: {
      title: 'तपाईंको विद्यार्थी प्रोफाइल पूरा गर्नुहोस्',
      editTitle: 'विद्यार्थी प्रोफाइल अद्यावधिक गर्नुहोस्',
      subtitle: 'तपाईंको ड्यासबोर्ड, लक्षित परीक्षा र भाषा प्रोफाइल अनुसार सेट हुनेछ।',
      fullName: 'पूरा नाम',
      photoLabel: 'प्रोफाइल फोटो',
      uploadPhoto: 'फोटो छान्नुहोस्',
      contactLabel: 'इमेल वा फोन नम्बर',
      programLabel: 'कोर्स / शैक्षिक कार्यक्रम',
      collegeLabel: 'कलेज / शिक्षण संस्था',
      academicYearLabel: 'अध्ययन वर्ष',
      semesterLabel: 'सेमेस्टर वा वर्ष विवरण',
      targetExamLabel: 'लक्षित परीक्षा',
      languageLabel: 'मनपर्ने भाषा',
      studyGoalLabel: 'दैनिक अध्ययन लक्ष्य (मिनेट)',
      weakSubjectsLabel: 'थप अभ्यास आवश्यक विषयहरू',
      consentText:
        'म MedDoseOfficial को सेवा सर्त र गोपनीयता नीतिमा सहमत छु र यो शैक्षिक सामग्री मात्र हो भनी बुझ्दछु।',
    },
  },
};
