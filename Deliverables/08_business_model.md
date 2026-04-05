# Section 6 — Business Model & Monetization

## Revenue Philosophy

We charge for the thing that creates the most value: the feedback loop. Reading content is table stakes — you can get that from books and blogs. What you cannot get anywhere else is:
1. An AI that evaluates your architecture and tells you exactly where you'd lose points in an interview
2. A gamified daily habit that forces you to practice
3. A structured progression from where you are to where you need to be

Free users get the content. Paid users get the engine that converts content into competence.

---

## Pricing Tiers

### Tier 1: Free

**Price:** $0/month forever

**Included:**
- Full access to Beginner content across all 3 tracks
- Daily challenge (1/day, no timer)
- 5 quiz questions/day
- 3 AI evaluations total (lifetime, not per month — used to demonstrate value)
- Basic streak tracking
- Access to 2 case studies (Netflix + Uber — highest demand, biggest hook)
- Public leaderboard view (read-only)

**What's gated:**
- Intermediate, Advanced, Expert content
- Unlimited AI evaluations
- Full case study library
- Mock interview mode
- Boss challenges
- Streak shields
- Premium XP multiplier (1.5x)

**Purpose of the free tier:** Demonstrate the product. Users who complete a free AI evaluation and get back a detailed critique of their architecture become believers. Conversion happens when users hit a content gate mid-learning-streak.

---

### Tier 2: Premium Monthly

**Price:** $29/month

**Included:**
- Everything in Free, plus:
- Full access to all content (Intermediate, Advanced, Expert)
- Unlimited AI architecture evaluations
- Full case study library (all companies, all depths)
- Mock interview mode (60-minute timed sessions)
- All boss challenges
- 3 streak shields/month
- 1.5x XP multiplier
- Priority AI evaluation (faster queue)
- Download model solutions as PDF

**Cancellation:** Cancel anytime, access until end of billing period

---

### Tier 3: Premium Annual

**Price:** $199/year (~$16.58/month)

**Savings:** 43% vs. monthly

**Included:**
- Everything in Premium Monthly
- **2x streak shields/month** (5 total vs. 3)
- **Quarterly mock interview with AI report** (dedicated 90-min session with full debrief)
- **Priority support** (response within 4 hours vs. 48 hours)
- **Early access to new content** (case studies, boss challenges 2 weeks before general release)

**Psychology:** Annual subscribers have made a commitment. They open the app more, complete more content, and have higher lifetime satisfaction scores. This tier reduces churn dramatically and improves unit economics.

---

### Tier 4: Team (5 seats)

**Price:** $99/month (5 seats = $19.80/user/month)

**Included:**
- 5 Premium Annual seats (pro-rated)
- Company leaderboard (internal competition within the team)
- Manager dashboard: view team XP, streaks, weak areas, completion rates
- Shared content library (team can bookmark and share content)
- Onboarding session (30-min video call with ArchitectIQ team)

**Target buyer:** Engineering managers at companies who want to upskill their teams before interviews or promotion cycles

**Sales motion:** Bottom-up — engineers sign up individually, refer teammates, manager sees usage and upgrades the team

---

### Tier 5: Enterprise

**Price:** $20–30/user/month (volume pricing, annual contract, 50+ seats minimum)

**Included:**
- All Team features, plus:
- Custom content (upload internal architecture docs, generate custom case studies from your stack)
- SSO/SAML integration
- Custom learning paths (e.g., "our engineers need to master Kafka and distributed transactions by Q3")
- Dedicated customer success manager
- Bulk interview readiness reports (exportable for L5→L6 calibration cycles)
- White-label option (your company's branding on the learning platform)
- API access (integrate with internal LMS or onboarding systems)

**Target buyer:** Engineering VPs and L&D teams at companies with 500+ engineers

**Sales motion:** Top-down — outbound to VP Engineering + L&D at Fortune 1000 and high-growth tech companies

---

## Revenue Model

### B2C Revenue Projection

| Metric | Month 6 | Month 12 | Month 24 | Month 36 |
|--------|---------|----------|----------|----------|
| Registered users | 25,000 | 80,000 | 300,000 | 800,000 |
| Free→Paid conversion | 6% | 7% | 8% | 9% |
| Paying users | 1,500 | 5,600 | 24,000 | 72,000 |
| Avg revenue/paying user | $22 | $23 | $24 | $25 |
| Monthly B2C revenue | $33K | $129K | $576K | $1.8M |
| Annual B2C run rate | $396K | $1.5M | $6.9M | $21.6M |

**Assumptions:**
- Organic growth via word-of-mouth among engineers (LinkedIn, Twitter/X, Blind)
- Conversion improves over time as onboarding and activation improve
- ARPU grows as more users shift to Annual plans and Team plans

### B2B Revenue Projection

| Metric | Month 12 | Month 24 | Month 36 |
|--------|----------|----------|----------|
| Team accounts (5-seat) | 50 | 300 | 1,000 |
| Enterprise accounts | 5 | 25 | 80 |
| Avg enterprise contract | $30K/yr | $35K/yr | $40K/yr |
| Annual B2B revenue | $210K | $2.1M | $8.4M |

### Combined Targets

| Year | ARR | Source |
|------|-----|--------|
| Year 1 | $2M | ~80% B2C, ~20% B2B |
| Year 2 | $9M | ~70% B2C, ~30% B2B |
| Year 3 | $30M | ~60% B2C, ~40% B2B |

---

## Unit Economics

### Customer Acquisition Cost (CAC)

**Target CAC:** <$30 for B2C, <$500 for B2B team accounts

**Acquisition channels and estimated CAC:**

| Channel | CAC | Volume | Notes |
|---------|-----|--------|-------|
| Organic (SEO, word-of-mouth) | ~$5 | High | Highest quality, longest to build |
| LinkedIn / Twitter content | ~$8 | Medium | Founder-led content drives signups |
| Referral program | ~$10 | Medium | Existing users refer peers |
| Reddit (r/cscareerquestions, r/ExperiencedDevs) | ~$12 | Medium | Native to target audience |
| Google Ads (interview prep keywords) | ~$25 | High | Can scale with budget |
| Influencer / YouTuber sponsorship | ~$20 | Medium | Tech YouTubers, system design channels |
| Product Hunt / Hacker News launch | ~$3 | One-time spike | High-quality early adopters |

**Blended CAC target:** $15–20 in Year 1

### Lifetime Value (LTV)

| Tier | Avg Subscription Length | Avg Revenue | LTV |
|------|------------------------|-------------|-----|
| Monthly | 5 months | $29/mo | $145 |
| Annual | 14 months (1.2 renewals) | $199/yr | $239 |
| Team | 18 months | $99/mo | $1,782 |

**Blended LTV target (B2C):** ~$180

**LTV:CAC ratio target:** 6:1 or better

At blended CAC of $18 and LTV of $180: **10:1 LTV:CAC** — strong unit economics.

---

## Growth Loops

### Loop 1: Interview Prep Flywheel

```
Engineer prepares for interview
    │
    ▼
Uses ArchitectIQ → improves → gets the job
    │
    ▼
Tells peers (Blind, LinkedIn post, team Slack)
    │
    ▼
Peers sign up → converts → repeats
```

This is not hypothetical. Duolingo, Anki, and Leetcode all grew primarily through word-of-mouth from users who got results. The story "I used ArchitectIQ and got an offer at Meta" is infinitely better marketing than any ad.

**How we accelerate this loop:**
- Built-in share mechanic: "I just passed my system design mock interview on ArchitectIQ — share to LinkedIn"
- Interview report export: after a mock interview, get a 1-page PDF summary you can share with your team
- Achievement badges show up on user profiles — visible social proof

### Loop 2: Team Referral Flywheel

```
Individual premium user joins a company
    │
    ▼
Refers teammates ("I've been using this to prep")
    │
    ▼
Team has 4+ users → manager gets auto-notification about team plan
    │
    ▼
Manager upgrades → team account → company leaderboard activates
    │
    ▼
Healthy team competition → lower individual churn, higher engagement
    │
    ▼
Manager becomes champion → enterprise deal
```

### Loop 3: Content SEO Flywheel

```
Publish deep case study (Netflix, Uber, etc.)
    │
    ▼
Ranks for "netflix recommendation system design" on Google
    │
    ▼
Engineers researching before interviews find it
    │
    ▼
Hit content gate → sign up for free → convert to paid
    │
    ▼
More revenue → fund more content → more SEO → repeats
```

The system design interview prep keyword space is extremely high-intent. Someone searching "how to design a URL shortener interview" is actively preparing for interviews. CAC from this channel is nearly zero once the content ranks.

---

## Monetization Mechanics (In-Product)

### Conversion Trigger Points

Users are most likely to convert at moments of felt need. We design conversion prompts around these:

| Moment | Prompt |
|--------|--------|
| Hit content gate (Intermediate content locked) | "You've completed the Beginner track. Unlock Intermediate — where the real interviews happen." |
| After first 3 AI evaluations (free lifetime limit) | "You've used all 3 free evaluations. Premium gives you unlimited — because the feedback loop is how you actually improve." |
| Streak at 7 days (no shield) | "Your 7-day streak is at risk tonight. Premium users get 3 streak shields/month." |
| Score 65% on practice problem (just missed passing) | "You're close. Unlock the model solution and see exactly where you lost points." |
| Boss challenge unlocked | "You've earned access to The Netflix Outage boss challenge. Premium required to attempt it." |
| Friend surpasses on leaderboard | "Sarah just passed you. She's on Premium with 1.5x XP. Upgrade to stay competitive." |

### Pricing Psychology

**Anchoring:** Annual plan shown first at the top ($199). Monthly shown as the secondary option. This makes $29/month feel cheap relative to $199/year.

**Discount framing:** "43% off" not "$80 savings" — percentage feels larger.

**Social proof at paywall:** "Join 47,000 engineers who've improved their system design with ArchitectIQ."

**Risk reversal:** 7-day money-back guarantee on Annual plans. Removes friction for first-time annual subscribers.

**Team pricing unlock:** "3+ teammates on Premium? You're paying too much — upgrade to Team and save 30%."

---

## Monetization Anti-Patterns We Explicitly Avoid

**1. No pay-to-win XP**
You cannot buy XP. The leaderboard reflects genuine learning, not purchasing power. If rich users could buy their way to the top, the social mechanics collapse.

**2. No artificial content gates early**
Gating content too early (before users have seen value) generates frustration, not conversions. Free users get enough to become believers before we ask them to pay.

**3. No dark patterns in cancellation**
One-click cancellation. No "pause instead of cancel" dark patterns. No fake countdown timers. Engineers talk on Blind and Reddit — dark patterns generate permanent brand damage.

**4. No ad-supported tier**
Ads in a focused learning environment destroy the flow state. We don't sell attention to advertisers; we sell outcomes to learners. These are incompatible business models.

---

## Financial Model Summary

### Break-Even Analysis

**Monthly fixed costs (pre-product-market fit):**

| Cost | Monthly |
|------|---------|
| Engineering team (3 people) | $45,000 |
| Content team (3 people) | $25,000 |
| Infrastructure | $2,000 |
| AI API costs | $1,500 |
| Tools, SaaS, misc | $3,000 |
| **Total** | **$76,500** |

**Break-even paying users at $25 avg revenue:**
$76,500 / $25 = **3,060 paying users**

This is achievable within 6 months of launch given a proper go-to-market.

### Funding Thesis

**Seed round target:** $3M
**Use of funds:**
- 18 months of runway
- Engineering team (2 full-stack, 1 mobile): $90K/month
- Content team (3): $35K/month
- AI costs (scale with users): $5–15K/month
- Marketing and growth: $20K/month

**Series A trigger:** $2M ARR with 40%+ month-12 retention

At $2M ARR with strong retention metrics, the product has demonstrated:
- Users who pay and stay
- Content that creates measurable interview outcomes
- Unit economics that work

That is a fundable Series A story in today's market.
