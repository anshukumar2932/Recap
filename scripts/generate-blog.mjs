import { mkdirSync, writeFileSync } from "node:fs";

const fallback = "https://anshukumar2932.github.io/Recap/";
const author = { "@type": "Person", "name": "Anshu Kumar", "url": "https://github.com/anshukumar2932" };
const posts = [
    {
        slug: "leetcode-daily-challenge-reminder",
        title: "LeetCode Daily Challenge Reminder: Never Miss a Problem",
        description: "Set a daily LeetCode reminder in Chrome, choose when notifications fire, and let Recap retry until the Daily Challenge is solved. Free and open source.",
        keywords: "leetcode reminder, leetcode daily challenge reminder, daily coding reminder, leetcode notifications, chrome extension reminder",
        cluster: "LeetCode reminders",
        sections: [
            {
                heading: "Why a fixed reminder beats an open-ended goal",
                paragraphs: [
                    "A daily goal only survives if it has a trigger. Picking a time to solve the LeetCode Daily Challenge turns a vague intention into a concrete event: at your chosen time, Chrome shows a notification and you know exactly what to do.",
                    "Recap keeps that trigger small. It checks the current Daily Challenge, shows the title, difficulty and topic tags, and leaves the actual solving to you."
                ]
            },
            {
                heading: "How Recap's reminders work",
                paragraphs: [
                    "Open Settings, choose your local check time and pick a retry interval of 15, 30, 60 or 120 minutes. Recap sends the first notification at your check time and retries at that interval until the challenge is marked complete.",
                    "Once the problem is solved, the reminders stop for the day. There is no separate calendar to maintain and no account to create; everything is stored locally in your browser."
                ]
            },
            {
                heading: "Set up your first reminder",
                paragraphs: [
                    "Sign in to LeetCode in Chrome, install Recap, then open the popup and visit Settings. Choose a time you can realistically protect, start with a 30 minute retry interval, and adjust it after a week of use."
                ]
            }
        ],
        faq: [
            { q: "Can I change the reminder time later?", a: "Yes. Settings keeps the check time and retry interval editable, so you can move your reminder to a different part of the day." },
            { q: "Do reminders stop when I solve the problem?", a: "Yes. Recap checks completion status and stops retrying for the day as soon as today's Daily Challenge is solved." }
        ]
    },
    {
        slug: "leetcode-streak-tracker",
        title: "LeetCode Streak Tracker: See Your Streak in the Toolbar",
        description: "Track your LeetCode streak with Recap. See today's completion status, current streak and problem details without opening another tab.",
        keywords: "leetcode streak tracker, leetcode streak tracking, coding streak tracker, leetcode progress tracker",
        cluster: "LeetCode streak tracking",
        sections: [
            {
                heading: "What a LeetCode streak actually tells you",
                paragraphs: [
                    "A streak is a simple measure of continuity: you solved the Daily Challenge today, and you did it yesterday too. It is not a score of difficulty or speed, but it is a useful signal that a practice habit is alive.",
                    "Recap shows the current LeetCode streak in the popup navbar so you can check it in seconds rather than opening a separate dashboard."
                ]
            },
            {
                heading: "Streak plus today's status",
                paragraphs: [
                    "The streak is most useful next to today's completion status. Recap shows whether the current Daily Challenge is solved, along with its difficulty and topic tags, so you can see both the long run and today's job.",
                    "Because the popup reads your signed-in LeetCode session, there is nothing to sync manually between the site and the extension."
                ]
            }
        ],
        faq: [
            { q: "Does Recap calculate the streak itself?", a: "Recap reads the streak reported by LeetCode for your signed-in account and displays it in the popup. It does not invent or inflate the number." },
            { q: "Do I need to stay signed in?", a: "Yes. LeetCode cookies in Chrome are required to read your username, challenge status and streak." }
        ]
    },
    {
        slug: "codeforces-streak-tracker",
        title: "Codeforces Streak Tracker for Consistent Practice",
        description: "Add your Codeforces handle to Recap and see your solving streak next to your LeetCode progress. Learn how Codeforces tracking works.",
        keywords: "codeforces streak tracker, codeforces tracking, codeforces activity tracker, competitive programming streak tracker",
        cluster: "Codeforces tracking",
        sections: [
            {
                heading: "Track two platforms without switching tabs",
                paragraphs: [
                    "If you practice on both LeetCode and Codeforces, keeping two separate streaks in your head is tiring. Recap lets you add a Codeforces handle in Settings and shows that streak alongside your LeetCode status.",
                    "The Codeforces integration reads public submissions for the handle you enter. It stays off until you turn it on."
                ]
            },
            {
                heading: "What the Codeforces streak shows",
                paragraphs: [
                    "The number reflects whether you solved a problem on Codeforces recently, based on the public activity for your handle. It is designed as a consistency check, not as a rating or contest ranking.",
                    "Use it alongside the LeetCode reminder: one nudge for the daily problem, one number that tells you whether your broader competitive programming routine is still on track."
                ]
            }
        ],
        faq: [
            { q: "Is my Codeforces handle public?", a: "The handle is stored locally in your browser. Recap only uses it to read public submission data from Codeforces." },
            { q: "Can I turn Codeforces tracking off?", a: "Yes. Remove or disable the handle in Settings and Recap stops checking Codeforces." }
        ]
    },
    {
        slug: "leetcode-chrome-extension",
        title: "LeetCode Chrome Extension: Install and Set Up Recap",
        description: "A practical guide to installing the Recap LeetCode Chrome extension, granting the permissions it needs and setting your first reminder.",
        keywords: "leetcode chrome extension, leetcode browser extension, install leetcode extension, leetcode reminder extension",
        cluster: "LeetCode browser extensions",
        sections: [
            {
                heading: "Before you install",
                paragraphs: [
                    "Recap is a Manifest V3 Chrome extension. Sign in to LeetCode in the same Chrome profile first, so the popup can read today's challenge and your completion status.",
                    "Download the release zip from GitHub, unpack it into a folder you will keep, and open chrome://extensions with Developer mode enabled."
                ]
            },
            {
                heading: "Load unpacked and check permissions",
                paragraphs: [
                    "Choose Load unpacked, select the unpacked folder, and pin Recap to the toolbar. The permissions page explains why cookies, alarms, notifications and storage are needed: they power sign-in detection, reminders and local settings.",
                    "Open the popup once to confirm your username appears. Then visit Settings to pick a reminder time and retry interval."
                ]
            }
        ],
        faq: [
            { q: "Where do I find the download?", a: "The latest release zip is on the Recap GitHub releases page." },
            { q: "Why does the extension ask for LeetCode cookies?", a: "Those cookies let Recap make the same read-only requests your browser already makes, so it can show your status and streak." }
        ]
    },
    {
        slug: "leetcode-notification-extension",
        title: "LeetCode Notification Extension: How Browser Reminders Work",
        description: "Understand Chrome notifications in Recap: reminder time, retry intervals and how completion detection stops alerts for the day.",
        keywords: "leetcode notification extension, leetcode notifications, daily problem notification, chrome notification extension",
        cluster: "LeetCode notifications",
        sections: [
            {
                heading: "One notification, then smart retries",
                paragraphs: [
                    "Recap sends its first Chrome notification at the local time you choose. If the Daily Challenge is still unsolved, it checks again after your selected retry interval and nudges again if needed.",
                    "You can choose 15, 30, 60 or 120 minutes. Short intervals suit a tight schedule; longer intervals suit a workday where you can solve the problem later."
                ]
            },
            {
                heading: "Why notifications stop",
                paragraphs: [
                    "Each retry checks completion status first. When today's problem is solved, Recap stops for the day instead of sending a notification you no longer need.",
                    "If notifications are not appearing, check that Chrome notifications are enabled for Recap, that your check time has passed, and that you are signed in to LeetCode."
                ]
            }
        ],
        faq: [
            { q: "Can I disable notifications but keep tracking?", a: "Yes. Turn notifications off in Settings and the popup will still show the challenge, status and streaks." },
            { q: "Do retries continue overnight?", a: "No. Retries are tied to the daily challenge check for that day." }
        ]
    },
    {
        slug: "daily-coding-reminder",
        title: "Daily Coding Reminder: Build a Practice Habit That Sticks",
        description: "Use a daily coding reminder to protect a small, repeatable practice slot. Tips for timing, retries and accountability.",
        keywords: "daily coding reminder, leetcode daily challenge reminder, coding practice reminders, programming practice reminder, coding habit tracker",
        cluster: "Daily coding reminders",
        sections: [
            {
                heading: "Make the reminder small enough to keep",
                paragraphs: [
                    "A sustainable coding habit starts with a slot you can actually protect. Fifteen focused minutes on the Daily Challenge beats an ambitious plan you abandon after three days.",
                    "Pick a time linked to something you already do: after lunch, before your first meeting, or right after you close your laptop. The existing routine becomes the cue."
                ]
            },
            {
                heading: "Use retries as a safety net",
                paragraphs: [
                    "A single alert is easy to miss. Recap's retry intervals give you a second and third chance without filling your screen with notifications, and the alerts stop automatically once you solve the problem.",
                    "Pair the reminder with a visible streak number. Seeing a run of days is a simple form of accountability that does not require a separate journal."
                ]
            }
        ],
        faq: [
            { q: "What if I miss a day?", a: "Resume the next day. The reminder is a cue to practice, not a punishment for a missed session." },
            { q: "Can I use Recap for general programming practice?", a: "Recap is built around the LeetCode Daily Challenge, with optional Codeforces tracking. It works best as a daily practice anchor rather than a full study planner." }
        ]
    },
    {
        slug: "leetcode-daily-challenge-tracker",
        title: "LeetCode Daily Challenge Tracker: Difficulty, Tags and Status",
        description: "See the current LeetCode Daily Challenge, its difficulty and topic tags, and whether you have solved it, directly in the Recap popup.",
        keywords: "leetcode daily challenge tracker, leetcode completion tracker, daily challenge tracking, leetcode progress tracker",
        cluster: "Daily challenge tracking",
        sections: [
            {
                heading: "Everything you need in the popup",
                paragraphs: [
                    "Recap surfaces today's problem title, a link to the challenge, its difficulty and topic tags. That is enough context to decide whether you have five minutes or thirty before you open LeetCode.",
                    "The same view shows completion status, so you do not have to click through to the site just to check whether today's work is already done."
                ]
            },
            {
                heading: "Why status matters more than a long list",
                paragraphs: [
                    "A tracker that lists hundreds of problems is useful for review but noisy for daily decisions. Recap keeps the current challenge front and centre and stops reminding you once it is complete.",
                    "Optional GitHub sync can commit an accepted solution, a problem README and a topic index if you want a longer-term record."
                ]
            }
        ],
        faq: [
            { q: "Does Recap show problem solutions?", a: "No. It shows the challenge details and links to LeetCode. GitHub sync only writes code you have already submitted and had accepted." },
            { q: "How often does status refresh?", a: "The popup refreshes from LeetCode when it opens, and the background check runs at the time and interval you configure." }
        ]
    },
    {
        slug: "coding-streak-tracker",
        title: "Coding Streak Tracker: LeetCode and Codeforces Together",
        description: "Track consistency across LeetCode and Codeforces with one lightweight Chrome extension. What a streak means and how Recap shows it.",
        keywords: "coding streak tracker, coding streak tracking, leetcode and codeforces tracker, coding habit tracker",
        cluster: "Coding streak tracking",
        sections: [
            {
                heading: "One habit, two signals",
                paragraphs: [
                    "LeetCode teaches daily problem discipline; Codeforces rewards sustained contest-style practice. A coding streak tracker that shows both gives you a fuller picture of consistency than either number alone.",
                    "Recap keeps the LeetCode streak in the popup navbar and adds the Codeforces streak once you provide a handle."
                ]
            },
            {
                heading: "Use the streak without chasing it",
                paragraphs: [
                    "A streak is feedback, not a contract. The useful part is noticing when it breaks and asking what got in the way, then adjusting the reminder time or retry interval.",
                    "Because Recap stores settings locally and runs in the toolbar, checking both streaks takes a few seconds and does not open a new workflow."
                ]
            }
        ],
        faq: [
            { q: "Does Recap track other platforms?", a: "No. It currently covers LeetCode and optional Codeforces activity." },
            { q: "Is a longer streak always better?", a: "No. It measures consistency, not problem difficulty or learning quality. Use it as one signal alongside the work itself." }
        ]
    },
    {
        slug: "open-source-coding-tracker",
        title: "Free Open Source Coding Tracker: How Recap Is Built",
        description: "Recap is a free, open-source Chrome extension. Explore the repository, permissions and how to contribute to the tracker.",
        keywords: "free open source coding tracker, open source coding tools, leetcode open source extension, open source chrome extension",
        cluster: "Open-source coding tools",
        sections: [
            {
                heading: "Why open source matters for a browser extension",
                paragraphs: [
                    "Extensions read sensitive information from the pages you visit. Recap's source is public so anyone can check exactly which requests it makes, what it stores locally and how reminders are scheduled.",
                    "The MIT licensed repository includes the popup, background service worker and the worker used for optional GitHub sign-in."
                ]
            },
            {
                heading: "Contributing and building from source",
                paragraphs: [
                    "Bug reports and pull requests are welcome on GitHub. Local builds use npm install followed by npm run build, then Load unpacked on the dist folder.",
                    "The privacy page documents every data source and destination, including the Cloudflare Worker used only for one-click GitHub sign-in."
                ]
            }
        ],
        faq: [
            { q: "Is Recap really free?", a: "Yes. The extension is free and open source, with no account system or paid tier." },
            { q: "Can I audit the permissions?", a: "Yes. The permissions page explains each one, and the source is available in the GitHub repository." }
        ]
    },
    {
        slug: "daily-dsa-practice",
        title: "Daily DSA Practice Tracker: A Simple Workflow",
        description: "Plan a daily DSA practice routine, track problems you solve and use reminders to keep the habit going.",
        keywords: "daily dsa practice tracker, leetcode daily challenge tracker, dsa practice tracking, algorithm practice tracker",
        cluster: "DSA practice tracking",
        sections: [
            {
                heading: "A repeatable DSA session",
                paragraphs: [
                    "A good daily DSA session has three parts: pick one problem, solve it without looking up the answer too early, and write down the pattern you learned. The LeetCode Daily Challenge provides the problem; Recap provides the cue.",
                    "Keep the session short enough to repeat. Consistency across weeks matters more than a single long marathon."
                ]
            },
            {
                heading: "Where tracking fits",
                paragraphs: [
                    "Use the completion status in Recap as your daily checkbox, the difficulty and tags as a simple review index, and optional GitHub sync if you want a written archive of accepted solutions.",
                    "If you also practise on Codeforces, add your handle to see that streak next to your LeetCode progress."
                ]
            }
        ],
        faq: [
            { q: "Do I need a paid DSA course?", a: "No. A daily problem plus honest review is enough to build the habit. Recap only handles the reminder and tracking layer." },
            { q: "Can Recap choose problems for me?", a: "It shows the LeetCode Daily Challenge chosen by LeetCode rather than picking problems itself." }
        ]
    },
    {
        slug: "daily-coding-challenge-extension",
        title: "Need an Extension for the Daily Coding Challenge? Why I Built Recap",
        description: "It is easy to forget the daily LeetCode problem, and one missed day breaks the streak. Here is why Recap exists and how it keeps the habit going.",
        keywords: "leetcode daily challenge extension, forgot leetcode daily problem, keep leetcode streak, leetcode monthly badges, leetcode reminder chrome extension",
        cluster: "Why Recap exists",
        sections: [
            {
                heading: "Motivation: the forgetting tendency",
                paragraphs: [
                    "We all have a strong tendency to forget whatever we find least important, but importance also has a priority list.",
                    "My motivation for building Recap was to earn as many of LeetCode's monthly badges as possible."
                ]
            }
        ],
        faq: [
            { q: "Does Recap solve the daily problem for me?", a: "No. Recap reminds you and shows today's problem and your completion status. Solving it is up to you." },
            { q: "What happens once I have solved it?", a: "Recap checks your completion status and stops reminding you for the day as soon as today's Daily Challenge is solved." }
        ]
    }
];

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
}

function jsonBlock(data) {
    return `<script type="application/ld+json">\n${JSON.stringify(data, null, 2)}\n</script>`;
}

function head({ title, description, keywords, canonicalPath, ogType, blocks }) {
    return `<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="author" content="Anshu Kumar">
    <meta name="keywords" content="${escapeHtml(keywords)}">
    <link rel="canonical" href="${fallback}${canonicalPath}">
    <link rel="icon" type="image/png" href="../assets/favicon.png">
    <link rel="apple-touch-icon" href="../assets/apple-touch-icon.png">
    <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
    <meta name="theme-color" content="#0b57d0">
    <meta property="og:type" content="${ogType}">
    <meta property="og:site_name" content="Recap">
    <meta property="og:locale" content="en_US">
    <meta property="og:title" content="${escapeHtml(title)}">
    <meta property="og:description" content="${escapeHtml(description)}">
    <meta property="og:url" content="${fallback}${canonicalPath}">
    <meta property="og:image" content="${fallback}assets/recap-og.webp">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="Recap LeetCode reminder Chrome extension">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(title)}">
    <meta name="twitter:description" content="${escapeHtml(description)}">
    <meta name="twitter:image" content="${fallback}assets/recap-og.webp">
    <meta name="twitter:image:alt" content="Recap LeetCode reminder Chrome extension">
    ${blocks.map(jsonBlock).join("\n    ")}
    <link rel="stylesheet" href="../assets/style.css">
    <!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "ff27040f640f4f04bc47ea9a1eae0f90"}'></script><!-- End Cloudflare Web Analytics -->
    <script src="../assets/site-url.js"></script>
</head>`;
}

function nav() {
    return `<header>
        <div class="container narrow nav">
            <a class="brand" href="../index.html">Recap</a>
            <nav class="nav-links" aria-label="Main navigation">
                <a href="../index.html">Home</a>
                <a href="../installation.html">Install</a>
                <a href="../troubleshooting.html">Troubleshooting</a>
                <a href="index.html">Blog</a>
                <a href="../index.html#faq">FAQ</a>
                <a href="https://github.com/anshukumar2932/Recap">GitHub</a>
            </nav>
        </div>
    </header>`;
}

function footer() {
    return `<footer class="site-footer">
        <div class="container narrow">
            <nav class="footer-nav" aria-label="Footer navigation">
                <a href="../index.html">Recap</a>
                <a href="../installation.html">Installation</a>
                <a href="../troubleshooting.html">Troubleshooting</a>
                <a href="index.html">Blog</a>
                <a href="../privacy.html">Privacy</a>
                <a href="../terms.html">Terms</a>
                <a href="https://github.com/anshukumar2932/Recap">GitHub</a>
            </nav>
            <p class="footer-description">Recap is a free, open-source Chrome extension for LeetCode reminders and streak tracking.</p>
            <p class="footer-copyright">© 2026 Recap.</p>
        </div>
    </footer>`;
}

function breadcrumb(items) {
    return `<div class="breadcrumb">${items.map((item) =>
        item.href ? `<a href="${item.href}">${escapeHtml(item.name)}</a>` : escapeHtml(item.name)
    ).join(' <span aria-hidden="true">/</span> ')}</div>`;
}

function articlePage(post) {
    const canonicalPath = `blog/${post.slug}.html`;
    const canonical = fallback + canonicalPath;
    const structured = [
        {
            "@context": "https://schema.org",
            "@graph": [
                {
                    "@type": "BlogPosting",
                    "headline": post.title,
                    "description": post.description,
                    "url": canonical,
                    "mainEntityOfPage": canonical,
                    "image": `${fallback}assets/recap-og.webp`,
                    "datePublished": "2026-11-30",
                    "dateModified": "2026-11-30",
                    "inLanguage": "en",
                    "keywords": post.keywords,
                    "articleSection": post.cluster,
                    "author": author,
                    "publisher": author
                },
                {
                    "@type": "BreadcrumbList",
                    "@id": `${canonical}#breadcrumb`,
                    "itemListElement": [
                        { "@type": "ListItem", "position": 1, "name": "Recap", "item": fallback },
                        { "@type": "ListItem", "position": 2, "name": "Blog", "item": `${fallback}blog/index.html` },
                        { "@type": "ListItem", "position": 3, "name": post.title, "item": canonical }
                    ]
                }
            ]
        }
    ];

    const sections = post.sections.map((section) => `<section>
                    <h2>${escapeHtml(section.heading)}</h2>
                    ${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("\n                    ")}
                </section>`).join("\n\n                ");

    const faqs = post.faq.map((item) => `<details>
                            <summary>${escapeHtml(item.q)}</summary>
                            <p>${escapeHtml(item.a)}</p>
                        </details>`).join("\n                        ");

    return `${head({ title: post.title, description: post.description, keywords: post.keywords, canonicalPath, ogType: "article", blocks: structured })}
<body>
    <a class="skip-link" href="#main-content">Skip to content</a>
    ${nav()}
    <main id="main-content">
        <div class="container narrow">
            ${breadcrumb([{ name: "Recap", href: "../index.html" }, { name: "Blog", href: "index.html" }, { name: post.cluster }])}
            <article class="prose">
                <p class="eyebrow">Recap blog · ${escapeHtml(post.cluster)}</p>
                <h1>${escapeHtml(post.title)}</h1>
                <p class="intro">${escapeHtml(post.description)}</p>

                ${sections}

                <section aria-labelledby="faq-heading">
                    <h2 id="faq-heading">Frequently asked questions</h2>
                    <div class="faq-list">
                        ${faqs}
                    </div>
                </section>

                <p><a class="button button-primary" href="../installation.html">Install Recap</a></p>
                <p><a href="index.html">← Back to all articles</a></p>
            </article>
        </div>
    </main>
    ${footer()}
</body>

</html>
`;
}

function indexPage() {
    const title = "Recap Blog – LeetCode Reminders, Streaks and Coding Habits";
    const description = "Practical guides to LeetCode reminders, streak tracking, Codeforces consistency and daily coding habits from the Recap Chrome extension.";
    const keywords = "leetcode reminder, leetcode streak tracker, codeforces streak tracker, coding habit tracker, daily coding reminder";
    const canonicalPath = "blog/index.html";
    const canonical = fallback + canonicalPath;
    const structured = [
        {
            "@context": "https://schema.org",
            "@graph": [
                {
                    "@type": "CollectionPage",
                    "name": title,
                    "description": description,
                    "url": canonical,
                    "inLanguage": "en",
                    "isPartOf": { "@type": "WebSite", "name": "Recap", "url": fallback },
                    "breadcrumb": { "@id": `${canonical}#breadcrumb` }
                },
                {
                    "@type": "ItemList",
                    "itemListElement": posts.map((post, index) => ({
                        "@type": "ListItem",
                        "position": index + 1,
                        "url": `${fallback}blog/${post.slug}.html`,
                        "name": post.title
                    }))
                },
                {
                    "@type": "BreadcrumbList",
                    "@id": `${canonical}#breadcrumb`,
                    "itemListElement": [
                        { "@type": "ListItem", "position": 1, "name": "Recap", "item": fallback },
                        { "@type": "ListItem", "position": 2, "name": "Blog", "item": canonical }
                    ]
                }
            ]
        }
    ];

    const cards = posts.map((post) => `<article class="feature">
                        <h3><a href="${post.slug}.html">${escapeHtml(post.title)}</a></h3>
                        <p>${escapeHtml(post.description)}</p>
                        <p><a href="${post.slug}.html">Read article →</a></p>
                    </article>`).join("\n                    ");

    return `${head({ title, description, keywords, canonicalPath, ogType: "website", blocks: structured })}
<body>
    <a class="skip-link" href="#main-content">Skip to content</a>
    ${nav()}
    <main id="main-content">
        <div class="container narrow">
            ${breadcrumb([{ name: "Recap", href: "../index.html" }, { name: "Blog" }])}
            <section class="section-heading">
                <p class="eyebrow">Recap blog</p>
                <h1>Guides for consistent coding practice</h1>
                <p>Short, practical articles about LeetCode reminders, streak tracking and building a daily habit.</p>
            </section>
            <div class="feature-grid">
                ${cards}
            </div>
        </div>
    </main>
    ${footer()}
</body>

</html>
`;
}

mkdirSync(new URL("../docs/blog/", import.meta.url), { recursive: true });
writeFileSync(new URL("../docs/blog/index.html", import.meta.url), indexPage());
for (const post of posts) {
    writeFileSync(new URL(`../docs/blog/${post.slug}.html`, import.meta.url), articlePage(post));
}
console.log(`Generated blog index and ${posts.length} articles.`);
