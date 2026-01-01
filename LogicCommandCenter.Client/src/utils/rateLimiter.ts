// Rate limiting and spam protection for contact form
// Prevents abuse and keeps within EmailJS free tier (200 emails/month)

interface RateLimitData {
  submissions: number[];
  lastSubmission: number;
}

const RATE_LIMIT_KEY = 'contact_rate_limit';
const COOLDOWN_MINUTES = 10; // 10 minutes between submissions from same browser
const DAILY_LIMIT = 5; // Max 5 submissions per day per browser
const MONTHLY_LIMIT = 15; // Max 15 submissions per month per browser

// Get rate limit data from localStorage
function getRateLimitData(): RateLimitData {
  try {
    const data = localStorage.getItem(RATE_LIMIT_KEY);
    return data ? JSON.parse(data) : { submissions: [], lastSubmission: 0 };
  } catch {
    return { submissions: [], lastSubmission: 0 };
  }
}

// Save rate limit data to localStorage
function saveRateLimitData(data: RateLimitData): void {
  try {
    localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save rate limit data:', error);
  }
}

// Clean old submissions (older than 30 days)
function cleanOldSubmissions(submissions: number[]): number[] {
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  return submissions.filter(timestamp => timestamp > thirtyDaysAgo);
}

// Check if user can submit based on rate limits
export function canSubmit(): { allowed: boolean; reason?: string; waitTime?: number } {
  const data = getRateLimitData();
  const now = Date.now();
  
  // Check cooldown period (10 minutes between submissions)
  const timeSinceLastSubmission = now - data.lastSubmission;
  const cooldownMs = COOLDOWN_MINUTES * 60 * 1000;
  
  if (timeSinceLastSubmission < cooldownMs) {
    const waitMinutes = Math.ceil((cooldownMs - timeSinceLastSubmission) / 60000);
    return {
      allowed: false,
      reason: `Please wait ${waitMinutes} minute${waitMinutes > 1 ? 's' : ''} before submitting again`,
      waitTime: waitMinutes,
    };
  }
  
  // Clean old submissions
  const cleanedSubmissions = cleanOldSubmissions(data.submissions);
  
  // Check daily limit (last 24 hours)
  const oneDayAgo = now - 24 * 60 * 60 * 1000;
  const dailySubmissions = cleanedSubmissions.filter(timestamp => timestamp > oneDayAgo);
  
  if (dailySubmissions.length >= DAILY_LIMIT) {
    return {
      allowed: false,
      reason: `Daily limit reached (${DAILY_LIMIT} messages per day). Please try again tomorrow.`,
    };
  }
  
  // Check monthly limit (last 30 days)
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
  const monthlySubmissions = cleanedSubmissions.filter(timestamp => timestamp > thirtyDaysAgo);
  
  if (monthlySubmissions.length >= MONTHLY_LIMIT) {
    return {
      allowed: false,
      reason: `Monthly limit reached (${MONTHLY_LIMIT} messages per month). Please contact via email directly.`,
    };
  }
  
  return { allowed: true };
}

// Record a successful submission
export function recordSubmission(): void {
  const data = getRateLimitData();
  const now = Date.now();
  
  data.lastSubmission = now;
  data.submissions = cleanOldSubmissions([...data.submissions, now]);
  
  saveRateLimitData(data);
}

// Get remaining submissions info
export function getRemainingSubmissions(): { daily: number; monthly: number } {
  const data = getRateLimitData();
  const now = Date.now();
  const cleanedSubmissions = cleanOldSubmissions(data.submissions);
  
  const oneDayAgo = now - 24 * 60 * 60 * 1000;
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
  
  const dailyCount = cleanedSubmissions.filter(timestamp => timestamp > oneDayAgo).length;
  const monthlyCount = cleanedSubmissions.filter(timestamp => timestamp > thirtyDaysAgo).length;
  
  return {
    daily: Math.max(0, DAILY_LIMIT - dailyCount),
    monthly: Math.max(0, MONTHLY_LIMIT - monthlyCount),
  };
}
