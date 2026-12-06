const yt = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

export const ACTIVITIES = [
  { key: "sun_salutation", cat: "Yoga", group: "Beginner Yoga", title: "Surya Namaskar (Sun Salutation)", min: 10, level: "Beginner",
    steps: ["Stand tall, palms together", "Flow through the 12 poses slowly with the breath", "Start with 3 rounds and build up"],
    safety: "Skip deep forward bends with back pain; avoid if pregnant without guidance.", video: yt("surya namaskar for beginners") },
  { key: "hamstring_flow", cat: "Yoga", group: "Flexibility", title: "Seated Forward Bend & Butterfly", min: 12, level: "Beginner",
    steps: ["Sit with legs extended, hinge at the hips", "Hold 30 s, then move to butterfly pose", "Breathe slowly, never bounce"],
    safety: "Stop at a gentle stretch. Pain means ease off.", video: yt("beginner flexibility yoga") },
  { key: "plank_warrior", cat: "Yoga", group: "Strength", title: "Warrior II & Plank Hold", min: 15, level: "Intermediate",
    steps: ["Hold Warrior II for 30 s each side", "Plank 20-40 s with a straight line", "Repeat 3 rounds"],
    safety: "Keep knees over ankles; drop knees in plank if needed.", video: yt("yoga for strength beginners") },
  { key: "yoga_nidra", cat: "Yoga", group: "Relaxation", title: "Shavasana & Body Scan", min: 10, level: "Beginner",
    steps: ["Lie on your back, arms by your side", "Move attention slowly from toes to head", "Rest without moving"],
    safety: "Use a pillow under knees for lower-back comfort.", video: yt("yoga nidra guided") },
  { key: "posture_set", cat: "Yoga", group: "Posture Exercises", title: "Cat-Cow & Chest Opener", min: 8, level: "Beginner",
    steps: ["On hands and knees, alternate arching and rounding", "Interlace hands behind back to open the chest", "Repeat 10 times"],
    safety: "Move within a pain-free range.", video: yt("posture correction yoga") },
  { key: "anulom_vilom", cat: "Meditation", group: "Breathing Exercises", title: "Anulom Vilom (Alternate Nostril)", min: 8, level: "Beginner",
    steps: ["Sit comfortably, spine straight", "Inhale left, exhale right, inhale right, exhale left", "Continue gently"],
    safety: "Never force or hold the breath if dizzy.", video: yt("anulom vilom pranayama") },
  { key: "box_breathing", cat: "Meditation", group: "Stress Management", title: "Box Breathing", min: 5, level: "Beginner",
    steps: ["Inhale 4 counts", "Hold 4", "Exhale 4", "Hold 4, repeat"], safety: "Shorten counts if uncomfortable.", video: yt("box breathing exercise") },
  { key: "mindful_sit", cat: "Meditation", group: "Mindfulness", title: "Mindful Sitting", min: 10, level: "Beginner",
    steps: ["Sit and notice your breath", "When the mind wanders, gently return", "End with three deep breaths"],
    safety: "Suitable for everyone.", video: yt("10 minute mindfulness meditation") },
  { key: "sleep_relax", cat: "Meditation", group: "Sleep Meditation", title: "4-7-8 Sleep Breathing", min: 6, level: "Beginner",
    steps: ["Inhale 4 counts through nose", "Hold 7", "Exhale 8 through mouth", "Repeat 4 cycles in bed"],
    safety: "Reduce counts if light-headed.", video: yt("sleep meditation 4-7-8 breathing") },
  { key: "brisk_walk", cat: "Fitness", group: "Walking", title: "Brisk Walk", min: 30, level: "Beginner",
    steps: ["Warm up 5 min at easy pace", "Walk briskly so talking is slightly harder", "Cool down 5 min"],
    safety: "Wear supportive shoes; hydrate.", video: yt("brisk walking workout at home") },
  { key: "bodyweight_basic", cat: "Fitness", group: "Beginner Workouts", title: "Bodyweight Circuit", min: 20, level: "Intermediate",
    steps: ["Squats x 12, wall push-ups x 10, glute bridges x 12", "Rest 60 s", "Repeat 3 rounds"],
    safety: "Focus on form over speed; stop with joint pain.", video: yt("beginner bodyweight workout") },
  { key: "full_stretch", cat: "Fitness", group: "Stretching", title: "Full-Body Stretch", min: 10, level: "Beginner",
    steps: ["Neck, shoulder, hip and calf stretches", "Hold each 20-30 s", "Breathe throughout"], safety: "No bouncing.", video: yt("full body stretching routine") },
];

export const ROUTINES = {
  weight_loss: ["brisk_walk", "bodyweight_basic", "box_breathing"],
  weight_gain: ["bodyweight_basic", "plank_warrior", "mindful_sit"],
  weight_maintenance: ["sun_salutation", "brisk_walk", "mindful_sit"],
  muscle_building: ["bodyweight_basic", "plank_warrior", "full_stretch"],
  general_fitness: ["sun_salutation", "brisk_walk", "anulom_vilom"],
};

export const CONCERNS = ["Hair Fall", "Bone Weakness", "Low Energy", "Fatigue", "Weak Immunity", "Digestive Issues", "Poor Sleep",
  "Skin Health", "Muscle Weakness", "Weight Management", "Stress", "Calcium Intake Concerns", "Iron Intake Concerns",
  "Vitamin D Intake Concerns", "Other Concerns"];

// Sample display prices (INR). Edit here; there is no payment integration.
export const DURATIONS = [["weekly", "Weekly"], ["monthly", "Monthly"], ["quarterly", "Quarterly"], ["half_yearly", "Half-Yearly"], ["yearly", "Yearly"]];
export const PLANS = [
  { key: "free", name: "Free", prices: null, features: ["BMI Calculator", "Manual Meal Entry", "Basic Nutrition Analysis", "Basic Dashboard", "Basic Wellness Recommendations"] },
  { key: "premium", name: "Premium", prices: { weekly: 49, monthly: 149, quarterly: 399, half_yearly: 749, yearly: 1299 },
    features: ["AI Food Image Scanning", "Advanced Nutrition Analysis", "Personalized Diet Charts", "Detailed Health Concern Analysis", "Weekly Nutrition Reports", "Advanced Progress Charts"] },
  { key: "plus", name: "Premium Plus", prices: { weekly: 79, monthly: 249, quarterly: 649, half_yearly: 1199, yearly: 1999 },
    features: ["All Premium Features", "Advanced Personalized Diet Plans", "Weekly and Monthly Diet Charts", "Detailed Nutrition Reports", "Advanced Wellness Recommendations", "Personalized Yoga and Meditation Plans"] },
];

export const FAQ = [
  ["Is NutriLens a medical service?", "No. NutriLens offers general nutrition education and tracking. It does not diagnose or treat conditions."],
  ["How accurate are the nutrition values?", "Values come from USDA FoodData Central, IFCT 2017 and standard Indian recipe estimates. Home recipes vary, so treat them as estimates."],
  ["Are photo scan results exact?", "No. The AI identifies foods and estimates portions from the photo; always review quantities before saving."],
  ["Who can see my data?", "Only you. Every record is protected by row-level security in the database."],
];
