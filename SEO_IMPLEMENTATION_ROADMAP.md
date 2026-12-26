# SEO Implementation Roadmap – Recap v1.2.0

**Document:** Implementation guide for the 1,000-phrase, 20-page SEO strategy  
**Created:** December 22, 2026  
**Status:** Ready to implement  

---

## What You Have

### 1. **SEO_SPECIFICATION.md** (1,035 lines)
A comprehensive SEO specification document containing:
- **Page 1–20** detailed metadata (title, meta description, H1, canonical, schema types)
- **Secondary keywords** (5–10 per page, hand-selected from the 1,000-phrase bank)
- **H2 section outlines** for content structure
- **Internal linking strategy** with hub pages and content clusters
- **Publishing phases** (Phase 1–4 over 8 weeks)
- **Content strategy** recommendations for each page
- **Validation checklist** before publishing

**Use this for:** Creating page outlines, writing content, defining metadata

### 2. **SEO_METADATA.json** (753 lines)
A machine-readable JSON file containing structured data for all 20 pages:
```json
{
  "pages": [
    {
      "id": 1,
      "url": "/",
      "primaryKeyword": "LeetCode Chrome extension",
      "title": "...",
      "metaDescription": "...",
      "h1": "...",
      "secondaryKeywords": [...],
      "schema": ["SoftwareApplication", "WebPage", "FAQPage"],
      "targetWordCount": "2500-3000"
    },
    ...
  ]
}
```

**Use this for:** Automation, database import, bulk metadata insertion, frontend generation

---

## 🚀 Implementation Strategy (8 Weeks)

### Phase 1: Core Features (Weeks 1–2)
**Pages:** 1, 2, 3, 4, 5  
**Effort:** High  
**Goal:** Establish authority on core Recap features

| Page | URL | Primary Keyword | Words | Complexity |
|------|-----|-----------------|-------|------------|
| 1 | `/` | LeetCode Chrome extension | 2500–3000 | High |
| 2 | `/leetcode-reminder/` | LeetCode daily reminder | 1500–2000 | Medium |
| 3 | `/leetcode-streak-tracker/` | LeetCode streak tracker | 1500–2000 | Medium |
| 4 | `/leetcode-github/` | LeetCode GitHub sync | 2000–2500 | High |
| 5 | `/leetcode-linkedin/` | LeetCode LinkedIn automation | 2500+ | High |

**Deliverable:** 5 feature pages with schema markup, internal links, and CTAs

---

### Phase 2: Guides & Blogs (Weeks 3–4)
**Pages:** 6, 7, 8, 9, 10  
**Effort:** Medium  
**Goal:** Build topical authority and answer user intent

| Page | Type | Primary Keyword | Words |
|------|------|-----------------|-------|
| 6 | Blog | Best Chrome extensions for LeetCode | 2000–2500 |
| 7 | Blog | Never miss LeetCode daily challenge | 1800–2200 |
| 8 | Blog | Build daily coding habit | 2200–2500 |
| 9 | Blog | Organize LeetCode solutions on GitHub | 2000–2500 |
| 10 | Blog | How to share LeetCode on LinkedIn | 2000–2300 |

**Deliverable:** 5 blog posts with guides, best practices, and templates

---

### Phase 3: Deep Guides (Weeks 5–6)
**Pages:** 11, 12, 13, 14, 15, 16  
**Effort:** High  
**Goal:** Provide comprehensive tutorials and advanced strategies

| Page | Type | Primary Keyword | Words |
|------|------|-----------------|-------|
| 11 | Blog | How to connect LeetCode to GitHub | 2500–3000 |
| 12 | Blog | LeetCode LinkedIn post templates | 1800–2200 |
| 13 | Blog | Share coding screenshots on LinkedIn | 1600–2000 |
| 14 | Blog | Automate accepted LeetCode solutions | 2200–2600 |
| 15 | Blog | Coding progress tracker | 1800–2200 |
| 16 | Blog | LeetCode interview prep routine | 2500–3000 |

**Deliverable:** 6 in-depth guides with step-by-step tutorials and templates

---

### Phase 4: Educational Content (Weeks 7–8)
**Pages:** 17, 18, 19, 20  
**Effort:** Medium  
**Goal:** Cover adjacent topics and long-tail keywords

| Page | Type | Primary Keyword | Words |
|------|------|-----------------|-------|
| 17 | Blog | Developer coding workflow | 2000–2400 |
| 18 | Blog | LeetCode for beginners | 2000–2500 |
| 19 | Blog | Competitive programming tracker | 1800–2200 |
| 20 | Page | About Recap FAQ | 2000–2500 |

**Deliverable:** 4 educational pages targeting beginners and advanced users

---

## Implementation Checklist

### Before Writing Any Content

- [ ] Read `SEO_SPECIFICATION.md` for complete page strategy
- [ ] Review `SEO_METADATA.json` for structured metadata
- [ ] Understand internal linking clusters (Reminders, GitHub, LinkedIn, Beginner, Interview)
- [ ] Set up content calendar (Weeks 1–8, phases, assignments)
- [ ] Prepare screenshot/diagram assets
- [ ] Create brand style guide for blog posts

### For Each Page

- [ ] **Write core content** (refer to H2 sections in specification)
- [ ] **Insert primary keyword** naturally in H1, first paragraph, 2–3 H2 sections
- [ ] **Integrate secondary keywords** (2–3 per H2 section, avoid stuffing)
- [ ] **Add internal links** (5–10 per page, use descriptive anchor text)
- [ ] **Insert images** with descriptive alt text
- [ ] **Add schema markup** (copy from specification, adjust for your site)
- [ ] **Set canonical URL** (self-referencing)
- [ ] **Write meta description** (copy from specification, 155–160 chars)
- [ ] **Validate HTML** (W3C validator)
- [ ] **Test mobile** (Chrome DevTools)
- [ ] **Check load time** (< 3 seconds)
- [ ] **Link from blog index** (latest 3 pages)

### Schema Markup Templates

**Copy these into each page:**

```html
<!-- BreadcrumbList (all pages) -->
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    {"@type": "ListItem", "position": 1, "name": "Recap", "item": "https://..."},
    {"@type": "ListItem", "position": 2, "name": "Features", "item": "https://..."},
    {"@type": "ListItem", "position": 3, "name": "Page Name", "item": "https://..."}
  ]
}
</script>

<!-- FAQPage (feature & blog pages with Q&A) -->
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "Question including primary keyword?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Answer with 1–2 secondary keywords..."
      }
    }
  ]
}
</script>

<!-- BlogPosting (blog articles) -->
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  "headline": "Title with keyword",
  "description": "Meta description",
  "author": {"@type": "Person", "name": "Anshu Kumar"},
  "datePublished": "2026-12-22"
}
</script>
```

---

## Content Cluster Strategy

### Cluster 1: Reminders
- Hub: Reminders page (`/leetcode-reminder/`)
- Nodes: Never Miss Blog, Build Habit Blog
- Cross-link: All 3 pages link to each other, plus GitHub & LinkedIn

### Cluster 2: GitHub
- Hub: GitHub feature page (`/leetcode-github/`)
- Nodes: GitHub Tutorial Blog, Organize Solutions Blog
- Cross-link: All 3 pages + Reminders, LinkedIn

### Cluster 3: LinkedIn
- Hub: LinkedIn feature page (`/leetcode-linkedin/`)
- Nodes: Share Blog, Templates Blog, Screenshots Blog
- Cross-link: All 4 pages + GitHub, Reminders

### Cluster 4: Beginners
- Hub: Beginners blog (`/blog/leetcode-for-beginners-daily-practice/`)
- Nodes: Reminders, Build Habit, Track Progress
- Cross-link: Beginner page → Reminders, Habit, Track pages

### Cluster 5: Interview Prep
- Hub: Interview blog (`/blog/leetcode-interview-preparation-routine/`)
- Nodes: GitHub, Reminders, Track Progress
- Cross-link: Interview page → all 3 supporting pages

---

## Internal Link Anchor Text Guide

**Use these natural, keyword-rich anchors:**

| Target | Anchor | Use When |
|--------|--------|----------|
| `/leetcode-reminder/` | "LeetCode daily reminder" | Talking about consistency |
| `/leetcode-streak-tracker/` | "Track your LeetCode streak" | Discussing progress |
| `/leetcode-github/` | "sync LeetCode to GitHub" | Covering portfolio |
| `/leetcode-linkedin/` | "auto-post LeetCode solutions" | Discussing sharing |
| `/blog/never-miss-...` | "never miss daily challenges" | Motivation context |
| `/blog/build-a-daily-coding-habit/` | "build a daily coding habit" | Habit formation |
| `/blog/organize-leetcode-...` | "organize your solutions" | Portfolio discussion |
| `/installation.html` | "install Recap" | CTA context |

---

## Content Quality Checklist

Each page must pass:

- [ ] **Readability:** Flesch-Kincaid score 60+ (accessible to developers)
- [ ] **Originality:** No copied content from competitors
- [ ] **Accuracy:** Technical claims verified, no false statements
- [ ] **Completeness:** All H2 sections have substantive content (200+ words each)
- [ ] **CTA Clarity:** Clear call-to-action (Install, Start, Connect, etc.)
- [ ] **Mobile Friendly:** Responsive layout, no horizontal scroll
- [ ] **Image Quality:** High-res screenshots, helpful diagrams
- [ ] **Link Health:** No 404 internal links, all anchors descriptive
- [ ] **Code Examples:** Real, working code if applicable (GitHub samples)

---

## Publishing Workflow

### Week-by-Week Publishing

```
Week 1–2 (Phase 1):
  Mon: Homepage finalize
  Wed: Reminders page
  Thu: Streak page
  Sat: GitHub page
  Mon: LinkedIn page
  → Submit sitemap to GSC

Week 3–4 (Phase 2):
  Mon: Best Extensions blog
  Wed: Never Miss blog
  Fri: Build Habit blog
  Mon: Organize Solutions blog
  Wed: Share on LinkedIn blog

Week 5–6 (Phase 3):
  Mon: GitHub Tutorial blog
  Fri: Post Templates blog
  Mon: Share Screenshots blog
  Fri: Automate Solutions blog
  Mon: Track Progress blog
  Wed: Interview Prep blog

Week 7–8 (Phase 4):
  Mon: Developer Workflow blog
  Fri: Beginners Guide blog
  Tue: Competitive Programming blog
  Thu: About/FAQ Recap page
  → Final sitemap update
```

### Post-Publishing Tasks

After each page publishes:

1. **Submit URL to Google Search Console**
   - Structure: `https://anshukumar2932.github.io/Recap/page-url/`
   - Wait 1–2 hours for crawl

2. **Add to Internal Linking**
   - Link from Blog Index (all blog posts)
   - Link from related feature pages
   - Add to Homepage hero CTA (top 5 pages)

3. **Monitor Performance** (Weekly)
   - GSC: Impressions, CTR, position
   - Google Analytics: Traffic, bounce rate, avg. session duration
   - Adjust copy if CTR < 10% after 2 weeks

4. **Update Sitemaps**
   - Add new page to `docs/sitemap.xml`
   - Add new page to `docs/sitemap-vercel.xml`
   - Resubmit to GSC

---

## Tools & Resources

### Content Writing
- Grammarly (grammar/tone)
- Hemingway Editor (readability)
- Google Docs (collaboration)

### SEO Validation
- [Schema.org Validator](https://validator.schema.org/)
- [Google Mobile-Friendly Test](https://search.google.com/test/mobile-friendly)
- [Google PageSpeed Insights](https://pagespeed.web.dev/)
- [Screaming Frog](https://www.screamingfrog.co.uk/seo-spider/) (crawl for broken links)

### Analytics
- Google Search Console (rankings, impressions, CTR)
- Google Analytics 4 (traffic, behavior, conversions)
- Chrome DevTools (mobile, load time, performance)

### Keyword Tracking
- Google Search Console (free, official)
- Ahrefs / SEMrush (optional, premium)
- Rank Tracker (free tier)

---

## Success Metrics (Target Timeline)

| Metric | 4 Weeks | 12 Weeks | 6 Months |
|--------|---------|----------|----------|
| **Indexed Pages** | 10 | 20 | 20 |
| **Organic Sessions/Month** | 100–200 | 500–1,000 | 2,000–5,000 |
| **Avg. Ranking Position** | 15–25 | 8–15 | 3–10 |
| **CTR from SERPs** | 2–5% | 5–8% | 8–12% |
| **Keywords Ranking** | 10–20 | 50–100 | 200–300 |

---

## Common Pitfalls to Avoid

❌ **Don't:**
- Keyword stuff (reading unnaturally)
- Copy competitor content verbatim
- Create 20 pages just to rank (make each valuable)
- Ignore mobile optimization
- Write short pages (< 1,000 words for guides)
- Forget internal linking
- Publish without schema markup
- Link to broken pages

✅ **Do:**
- Write for humans first, search engines second
- Cite sources and provide original insights
- Focus on user intent (Why are they searching?)
- Test on mobile before publishing
- Use descriptive anchor text
- Validate every URL before publishing
- Monitor rankings weekly

---

## Next Steps

1. **Review this document** with your writing team
2. **Read `SEO_SPECIFICATION.md`** in full (1 hour)
3. **Review `SEO_METADATA.json`** structure (15 min)
4. **Create content calendar** (map writers to phases)
5. **Set up tracking** in Google Search Console
6. **Start Week 1–2 (Phase 1)** with homepage & feature pages
7. **Publish 1–2 pages per week** to maintain momentum
8. **Monitor rankings** in GSC after 4 weeks
9. **Adjust strategy** based on performance data

---

## Questions?

Refer to:
- **Strategy questions:** SEO_SPECIFICATION.md (sections 1–9)
- **Metadata questions:** SEO_METADATA.json (pages array)
- **Implementation questions:** This document (sections on clusters, links, checklists)
- **Technical questions:** docs/installation.html, troubleshooting.html

**Good luck! 🚀**

