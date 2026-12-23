import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { Course } from "../models/Course.js";
import { Resource } from "../models/Resource.js";
import { User } from "../models/User.js";

async function upsertUser({
  name,
  email,
  password,
  role,
  hasToolsAccess,
  accessSource,
  cohortNote = "",
}) {
  const normalized = email.toLowerCase();
  const existing = await User.findOne({ email: normalized });
  if (existing) {
    return existing;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  return User.create({
    name,
    email: normalized,
    passwordHash,
    role,
    isBlocked: false,
    isVerified: true, // Ready for reviewers immediately
    hasToolsAccess,
    accessSource,
    cohortNote,
  });
}

async function seed() {
  await connectDB();

  console.log("Seeding verified test users...");
  const admin = await upsertUser({
    name: "Speakwip Admin",
    email: "admin@speakwipvalley.com",
    password: "Admin@123",
    role: "admin",
    hasToolsAccess: true,
    accessSource: "offline_cohort",
  });

  const instructor = await upsertUser({
    name: "Shohan Instructor",
    email: "instructor@speakwipvalley.com",
    password: "Instructor@123",
    role: "instructor",
    hasToolsAccess: true,
    accessSource: "offline_cohort",
  });

  await upsertUser({
    name: "Shoaib Student",
    email: "student@speakwipvalley.com",
    password: "Student@123",
    role: "student",
    hasToolsAccess: true, // Seeded student starts unlocked for easy evaluation
    accessSource: "offline_cohort",
    cohortNote: "Hathazari Batch 01",
  });

  console.log("Seeding courses & workshops...");
  const coursesData = [
    {
      title: "English Essentials",
      slug: "english-essentials",
      description:
        "Built especially for Hathazari beginners and Madrasa students. Combines solid A1–A2 grammar and speaking foundations with practical everyday functionals spanning A1 through C2.",
      level: "A1-A2",
      category: "foundation",
      priceBDT: 1500,
      priceUSD: 15,
      seatLimit: 30,
      enrolledCount: 18,
      instructorId: instructor._id,
      syllabusTopics: [
        "12-Tense Verb Conjugation with Bangla Patterns",
        "Oxford 3000 Core Vocabulary & Sentence Building",
        "Daily Questions, Requests & Functional English (A1–C2)",
        "Pronunciation Basics & Classroom Speaking Drills",
      ],
      scheduleNote: "Offline — Sun, Tue, Thu (Hathazari Campus)",
      isPublished: true,
    },
    {
      title: "Expanded English Core",
      slug: "expanded-english-core",
      description:
        "Take your English from intermediate to mastery. Covers phrasal verbs, idioms, advanced functionals, past of modals, passive structures, and fluent academic expression from B1 to C2.",
      level: "B1-C2",
      category: "core",
      priceBDT: 2200,
      priceUSD: 22,
      seatLimit: 25,
      enrolledCount: 12,
      instructorId: instructor._id,
      syllabusTopics: [
        "High-Frequency Phrasal Verbs & Idioms",
        "Past of Modals (should have, must have, could have)",
        "Active vs. Passive Voice in Formal & Spoken Contexts",
        "Advanced Functionals, Debate & Presentation Skills",
      ],
      scheduleNote: "Offline — Sat, Mon, Wed (Hathazari Campus)",
      isPublished: true,
    },
    {
      title: "Pronunciation Clinic",
      slug: "pronunciation-clinic",
      description:
        "Focused workshop on clear British RP vowel sounds, word stress, intonation, and connected speech habits for confident everyday speaking.",
      level: "All",
      category: "workshop",
      priceBDT: 600,
      priceUSD: 6,
      seatLimit: 20,
      enrolledCount: 9,
      instructorId: instructor._id,
      syllabusTopics: [
        "Short vs. Long Vowel Contrasts",
        "Word Stress & Schwa Sound Mastery",
        "Shadowing Technique with Short Audio Clips",
      ],
      scheduleNote: "Weekend Workshop — Friday Morning",
      isPublished: true,
    },
    {
      title: "Story Reading Lab",
      slug: "story-reading-lab",
      description:
        "Build natural reading speed and vocabulary retention through graded short stories, contextual guessing, and guided comprehension checks.",
      level: "A1-A2",
      category: "workshop",
      priceBDT: 500,
      priceUSD: 5,
      seatLimit: 25,
      enrolledCount: 14,
      instructorId: instructor._id,
      syllabusTopics: [
        "Active Reading Without Over-Translating",
        "Context Clues & Select-to-Translate Practice",
        "Retelling Stories in Your Own Words",
      ],
      scheduleNote: "Weekend Workshop — Friday Afternoon",
      isPublished: true,
    },
    {
      title: "Speaking Fluency Room",
      slug: "speaking-fluency-room",
      description:
        "Live interactive conversation circles practicing real-world scenarios—interviews, introductions, storytelling, and structured opinions.",
      level: "B1-C2",
      category: "workshop",
      priceBDT: 800,
      priceUSD: 8,
      seatLimit: 18,
      enrolledCount: 11,
      instructorId: instructor._id,
      syllabusTopics: [
        "Impromptu Speaking Without Freezing",
        "Discourse Markers & Natural Fillers",
        "Structured Q&A & Peer Feedback",
      ],
      scheduleNote: "Weekend Workshop — Saturday Evening",
      isPublished: true,
    },
    {
      title: "Writing Accuracy Workshop",
      slug: "writing-accuracy-workshop",
      description:
        "Master clean paragraphs, emails, and short essays using practical sentence connectors, tense consistency, and targeted grammar review.",
      level: "All",
      category: "workshop",
      priceBDT: 700,
      priceUSD: 7,
      seatLimit: 22,
      enrolledCount: 7,
      instructorId: instructor._id,
      syllabusTopics: [
        "Paragraph Structure & Linking Words",
        "Fixing Common Bangla-to-English Translation Errors",
        "Formal Email & Journal Writing Practice",
      ],
      scheduleNote: "Weekend Workshop — Thursday Evening",
      isPublished: true,
    },
  ];

  for (const item of coursesData) {
    await Course.findOneAndUpdate({ slug: item.slug }, item, {
      upsert: true,
      new: true,
    });
  }

  console.log("Seeding curated resources...");
  const resourcesData = [
    {
      title: "POC English",
      type: "youtube",
      creatorName: "POC English",
      url: "https://www.youtube.com/@POCEnglish",
      cefrLevels: ["A2", "B1", "B2"],
      description: "Clear, energetic lessons on grammar, vocabulary, and everyday fluency.",
    },
    {
      title: "English With Lucy",
      type: "youtube",
      creatorName: "Lucy Bella Earl",
      url: "https://www.youtube.com/@EnglishwithLucy",
      cefrLevels: ["B1", "B2", "C1"],
      description: "British pronunciation, natural vocabulary, idioms, and polished speaking.",
    },
    {
      title: "Smashing English",
      type: "youtube",
      creatorName: "Smashing English",
      url: "https://www.youtube.com/results?search_query=Smashing+English",
      cefrLevels: ["A2", "B1", "B2"],
      description: "Practical British English phrases and real-life conversation breakdowns.",
    },
    {
      title: "ETJ English",
      type: "youtube",
      creatorName: "Elliott",
      url: "https://www.youtube.com/@ETJEnglish",
      cefrLevels: ["B1", "B2", "C1"],
      description: "Deep dives into British RP pronunciation, connected speech, and intonation.",
    },
    {
      title: "Pronunciation with Emma",
      type: "youtube",
      creatorName: "Emma",
      url: "https://www.youtube.com/@PronunciationwithEmma",
      cefrLevels: ["A2", "B1", "B2"],
      description: "Step-by-step mouth position guides for natural British English sounds.",
    },
    {
      title: "TED-Ed",
      type: "youtube",
      creatorName: "TED-Ed",
      url: "https://www.youtube.com/@TEDEd",
      cefrLevels: ["B1", "B2", "C1"],
      description: "Short animated lessons ideal for listening comprehension and academic vocabulary.",
    },
    {
      title: "Oxford Union",
      type: "youtube",
      creatorName: "Oxford Union",
      url: "https://www.youtube.com/@OxfordUnion",
      cefrLevels: ["C1", "C2"],
      description: "World-class debates and talks for advanced listening and persuasive rhetoric.",
    },
    {
      title: "TEDx Talks",
      type: "youtube",
      creatorName: "TEDx",
      url: "https://www.youtube.com/@TEDx",
      cefrLevels: ["B2", "C1", "C2"],
      description: "Diverse speakers, accents, and storytelling styles from around the world.",
    },
    {
      title: "6 Minute English",
      type: "podcast",
      creatorName: "BBC Learning English",
      url: "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english",
      cefrLevels: ["A2", "B1", "B2"],
      description: "Bite-sized weekly discussions on real-world topics with clear vocabulary notes.",
    },
    {
      title: "Luke's English Podcast",
      type: "podcast",
      creatorName: "Luke Thompson",
      url: "https://teacherluke.co.uk/",
      cefrLevels: ["B1", "B2", "C1"],
      description: "Long-form natural British English listening practice with humor and transcripts.",
    },
  ];

  for (const resItem of resourcesData) {
    await Resource.findOneAndUpdate(
      { title: resItem.title },
      { ...resItem, createdBy: admin._id },
      { upsert: true, new: true }
    );
  }

  console.log("Seed completed successfully!");
  console.log("Test logins:");
  console.log("  Admin:      admin@speakwipvalley.com / Admin@123");
  console.log("  Instructor: instructor@speakwipvalley.com / Instructor@123");
  console.log("  Student:    student@speakwipvalley.com / Student@123 (Tools Unlocked)");

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});