# Domain Migration Guide – GitHub to Vercel

**Migration Date:** December 22, 2026  
**Primary Domain:** https://recap-streak.vercel.app/  
**GitHub Domain (Legacy):** https://anshukumar2932.github.io/Recap/  

---

## Overview

Recap is migrating from GitHub Pages to Vercel CDN as the primary production domain. All URLs, canonical tags, sitemap entries, and SEO references now point to `recap-streak.vercel.app`.

---

## What Changed

### URLs Updated

| Element | Old | New |
|---------|-----|-----|
| **Primary Domain** | `anshukumar2932.github.io/Recap/` | `recap-streak.vercel.app/` |
| **Homepage** | `/Recap/` | `/` |
| **Installation** | `/Recap/installation.html` | `/installation.html` |
| **LinkedIn Page** | `/Recap/leetcode-linkedin/` | `/leetcode-linkedin/` |
| **Blog Index** | `/Recap/blog/index.html` | `/blog/index.html` |

### Canonical Tags

**All HTML pages updated:**
- Homepage: `https://recap-streak.vercel.app/`
- Installation: `https://recap-streak.vercel.app/installation.html`
- LinkedIn: `https://recap-streak.vercel.app/leetcode-linkedin/`
- All blog posts: `https://recap-streak.vercel.app/blog/[article-slug]/`

### SEO Configuration

**Updated Documents:**
- ✅ `docs/SEO_SPECIFICATION.md` – All 23 canonical URLs updated to Vercel
- ✅ `docs/SEO_METADATA.json` – All 20 page URLs updated to Vercel
- ✅ All HTML files in `/docs/` – Canonical tags, Open Graph, Twitter, structured data
- ✅ `docs/sitemap.xml` – All URLs now point to Vercel
- ✅ `docs/sitemap-vercel.xml` – Primary sitemap for Vercel domain
- ✅ `docs/vercel.json` – Added headers for X-Robots-Tag compliance

---

## SEO Impact & Mitigation

### 301 Redirects (Critical)

GitHub Pages must 301-redirect to Vercel to preserve rankings.

**Setup Instructions:**

1. **Add GitHub Pages redirect script** (if keeping GitHub repo active):
   - Create `_redirects` file in GitHub Pages root
   - Or use GitHub's custom domain redirect feature
   - Or add JavaScript redirect in GitHub Pages 404 page

   **Example JavaScript redirect** (add to GitHub Pages 404.html):
   ```html
   <script>
     const path = window.location.pathname.replace('/Recap', '');
     window.location.href = 'https://recap-streak.vercel.app' + path;
   </script>
   ```

2. **Vercel redirects configured** in `docs/vercel.json`:
   - Blog URL normalization (old URLs → /blog/ paths)
   - LinkedIn OAuth callback (`/linkedin`)
   - Future custom domain redirects

### Google Search Console Actions

**After migration:**

1. **Add Vercel domain as new property**
   - Verify: Use DNS, HTML file, or Google Search Console meta tag
   - Wait for verification (usually 24–48 hours)

2. **Update GSC settings**
   - Preferred domain: `recap-streak.vercel.app` (not www)
   - Change of address: Set GitHub Pages → Vercel (301 redirects)
   - Wait 24–48 hours for processing

3. **Monitor rankings**
   - Existing keywords should retain rankings (301 = rank preservation)
   - Track impressions, CTR, average position
   - Report any ranking drops > 10%

4. **Update sitemap in GSC**
   - Remove: `https://anshukumar2932.github.io/Recap/sitemap.xml`
   - Add: `https://recap-streak.vercel.app/sitemap.xml`

### Backlinks & References

**Update external links pointing to GitHub:**
- Twitter profile links
- LinkedIn company page links
- GitHub README links
- Blog comments or references

**New link structure:**
```
OLD: https://anshukumar2932.github.io/Recap/
NEW: https://recap-streak.vercel.app/
```

---

## GitHub Repository Redirect Options

### Option 1: GitHub Pages Redirect (Recommended)

**File:** `docs/404.html` (GitHub Pages default 404)

```html
<!DOCTYPE html>
<html>
<head>
  <title>Redirecting to Vercel...</title>
  <meta charset="utf-8" />
  <meta http-equiv="refresh" content="0; url=https://recap-streak.vercel.app" />
  <link rel="canonical" href="https://recap-streak.vercel.app" />
</head>
<body>
  <p>Redirecting to <a href="https://recap-streak.vercel.app">https://recap-streak.vercel.app</a>...</p>
  <script>
    const path = window.location.pathname.replace('/Recap', '') || '/';
    window.location.href = 'https://recap-streak.vercel.app' + path;
  </script>
</body>
</html>
```

**How it works:**
- GitHub Pages serves 404.html for any non-matching route
- JavaScript redirects to Vercel, preserving path
- Meta refresh as fallback
- 301-equivalent for SEO purposes

### Option 2: GitHub Desktop Redirect

If migrating the GitHub repository entirely:

1. Update `docs/index.html` with meta redirect:
   ```html
   <meta http-equiv="refresh" content="0; url=https://recap-streak.vercel.app/" />
   ```

2. Add canonical tag:
   ```html
   <link rel="canonical" href="https://recap-streak.vercel.app/" />
   ```

3. Push to GitHub; GitHub Pages will redirect all traffic

### Option 3: Archive & Close GitHub Pages

If not maintaining GitHub Pages:

1. Update GitHub README with:
   ```markdown
   # Recap

   This repository is now deployed at [recap-streak.vercel.app](https://recap-streak.vercel.app).

   For the latest, visit the **[Vercel deployment](https://recap-streak.vercel.app)**.
   ```

2. Disable GitHub Pages in repo settings
3. Set up 301 redirects via Vercel

---

## Vercel Configuration

### Current Setup

**vercel.json (docs/ folder):**
- ✅ `cleanUrls: true` – Remove .html extensions
- ✅ Blog redirects configured
- ✅ X-Robots-Tag header added for compliance
- ✅ LinkedIn OAuth callback (`/linkedin`)

**Deployment:**
- Domain: `recap-streak.vercel.app`
- Root: `/docs/`
- Branch: `main`

### DNS Setup (If Custom Domain)

If using custom domain (e.g., `recap.dev`):

```dns
recap.dev    CNAME   cname.vercel.com
www.recap.dev CNAME   cname.vercel.com
```

**Update all URLs to custom domain:**
```
https://recap-streak.vercel.app → https://recap.dev
```

---

## Testing Migration

### Pre-Launch Checklist

- [ ] All canonical URLs point to Vercel
- [ ] All relative links use `/` paths (not `/Recap/`)
- [ ] GitHub 301 redirects configured
- [ ] Sitemaps updated (both locations)
- [ ] Meta tags (OG, Twitter) use Vercel URLs
- [ ] Schema markup URLs point to Vercel
- [ ] Asset paths work (images, CSS, JS)

### Test URLs

```bash
# Homepage
https://recap-streak.vercel.app/

# Installation
https://recap-streak.vercel.app/installation.html

# LinkedIn
https://recap-streak.vercel.app/leetcode-linkedin/

# Blog
https://recap-streak.vercel.app/blog/

# OAuth callback
https://recap-streak.vercel.app/linkedin
```

### Test GitHub Redirects

```bash
# Old GitHub URL should redirect
https://anshukumar2932.github.io/Recap/
# → Should 301 to https://recap-streak.vercel.app/

# Old GitHub URL with path
https://anshukumar2932.github.io/Recap/installation.html
# → Should 301 to https://recap-streak.vercel.app/installation.html
```

---

## SEO Monitoring (Post-Migration)

### Week 1

- ✓ Verify Vercel domain in GSC
- ✓ Submit sitemap (Vercel)
- ✓ Remove sitemap (GitHub) from GSC
- ✓ Check for 301 redirect compliance
- ✓ Monitor index coverage

### Week 2–4

- ✓ Track keyword positions (should remain stable)
- ✓ Monitor organic traffic (should not drop)
- ✓ Check for 404 errors in GSC
- ✓ Verify no duplicate content warnings
- ✓ Confirm all pages crawlable

### Month 1–3

- ✓ Analyze organic traffic growth
- ✓ Check long-tail keyword rankings
- ✓ Monitor Core Web Vitals (Vercel should be faster)
- ✓ Update external backlinks if needed
- ✓ Report on keyword expansion

---

## Rollback Plan

If issues occur:

1. **Revert canonical URLs** to GitHub domain (docs/index.html, etc.)
2. **Update vercel.json** to redirect Vercel → GitHub
3. **Revert SEO documents** to GitHub URLs
4. **Remove GitHub 301 redirects** (restore to serve as primary)
5. **Update GSC** (change back to GitHub domain)
6. **Wait 24–48 hours** for GSC to reprocess

---

## URLs Reference

### Primary Domain
- **Production:** `https://recap-streak.vercel.app/`
- **GitHub (Legacy):** `https://anshukumar2932.github.io/Recap/` (redirects to Vercel)

### Key Pages
| Page | Vercel URL |
|------|-----------|
| Homepage | `https://recap-streak.vercel.app/` |
| Installation | `https://recap-streak.vercel.app/installation.html` |
| Troubleshooting | `https://recap-streak.vercel.app/troubleshooting.html` |
| Privacy | `https://recap-streak.vercel.app/privacy.html` |
| Blog Index | `https://recap-streak.vercel.app/blog/index.html` |
| LinkedIn Landing | `https://recap-streak.vercel.app/leetcode-linkedin/` |
| LinkedIn OAuth Callback | `https://recap-streak.vercel.app/linkedin` |

---

## Questions?

Refer to:
- **SEO Impact:** See "SEO Impact & Mitigation" section
- **GitHub Setup:** See "GitHub Repository Redirect Options"
- **Vercel Config:** See "Vercel Configuration"
- **Testing:** See "Testing Migration" section

**Migration Status:** ✅ Complete – All URLs updated, redirects configured.

