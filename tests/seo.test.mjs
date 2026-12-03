import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const docsDir = new URL("../docs/", import.meta.url);
const blogFiles = readdirSync(new URL("blog/", docsDir))
    .filter((name) => name.endsWith(".html") && name !== "index.html")
    .sort();
const paths = [
    "", "installation.html", "troubleshooting.html", "blog/index.html",
    ...blogFiles.map((file) => `blog/${file}`), "privacy.html", "terms.html"
];
const pages = paths.map((path) => path || "index.html");
const fallback = "https://anshukumar2932.github.io/Recap/";
const vercel = "https://recap-streak.vercel.app/";

const read = (name) => readFileSync(new URL(name, docsDir), "utf8");

function metas(html) {
    return Array.from(html.matchAll(/<meta\s+([^>]+)>/g), (match) => {
        const attributes = {};
        for (const pair of match[1].matchAll(/([\w:-]+)="([^"]*)"/g)) {
            attributes[pair[1]] = pair[2];
        }
        return attributes;
    });
}

function meta(html, key, value) {
    return metas(html).find((attributes) => attributes[key] === value);
}

function canonical(html) {
    return html.match(/<link rel="canonical" href="([^"]+)">/)[1];
}

function structuredData(html) {
    return Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g), (match) =>
        JSON.parse(match[1])
    );
}

test("SEO: every page has a unique title, description and self canonical", () => {
    const titles = new Set();

    for (const page of pages) {
        const html = read(page);
        const title = html.match(/<title>([^<]+)<\/title>/)[1];
        const description = meta(html, "name", "description")?.content ?? "";

        assert.ok(title.length >= 20 && title.length <= 70, page);
        assert.ok(!titles.has(title), `${page}: duplicate title`);
        titles.add(title);
        assert.ok(description.length >= 90 && description.length <= 220, page);
        assert.match(meta(html, "name", "robots")?.content ?? "", /index, follow/, page);
        assert.equal(canonical(html), fallback + (page === "index.html" ? "" : page), page);
    }
});

test("SEO: Open Graph and Twitter tags are complete on every page", () => {
    for (const page of pages) {
        const html = read(page);
        const image = fallback + "assets/recap-og.webp";
        const ogTypes = {
            "index.html": "website",
            "installation.html": "article",
            "troubleshooting.html": "article",
            "privacy.html": "website",
            "terms.html": "website",
            "blog/index.html": "website"
        };
        const ogType = ogTypes[page] ?? "article";
        const expected = {
            "og:type": ogType,
            "og:site_name": "Recap",
            "og:locale": "en_US",
            "og:url": canonical(html),
            "og:image": image,
            "og:image:width": "1200",
            "og:image:height": "630"
        };

        for (const [property, value] of Object.entries(expected)) {
            assert.equal(meta(html, "property", property)?.content, value, `${page}: ${property}`);
        }

        for (const property of ["og:title", "og:description", "og:image:alt"]) {
            assert.ok(meta(html, "property", property)?.content, `${page}: ${property}`);
        }

        assert.equal(meta(html, "name", "twitter:card")?.content, "summary_large_image", page);
        assert.equal(meta(html, "name", "twitter:image")?.content, image, page);

        for (const name of ["twitter:title", "twitter:description", "twitter:image:alt"]) {
            assert.ok(meta(html, "name", name)?.content, `${page}: ${name}`);
        }
    }
});

test("SEO: author and keyword metadata target the main search terms", () => {
    for (const page of pages) {
        const html = read(page);
        assert.equal(meta(html, "name", "author")?.content, "Anshu Kumar", page);
        assert.match(meta(html, "name", "keywords")?.content ?? "", /leetcode|codeforces/i, page);
    }

    const index = read("index.html");
    assert.match(meta(index, "name", "keywords").content, /codeforces/i);
    assert.match(canonical(index), /\/$/);
});

test("SEO: structured data is valid, host-agnostic and page-specific", () => {
    for (const page of pages) {
        const html = read(page);
        const blocks = structuredData(html);
        const types = blocks.flatMap((block) =>
            block["@graph"] ? block["@graph"].map((node) => node["@type"]) : [block["@type"]]
        );

        assert.ok(blocks.length > 0, page);
        assert.ok(!html.includes(vercel), `${page}: Vercel URL would not be rewritten`);

        const urls = JSON.stringify(blocks).match(/https:\/\/[^"\s]+/g) ?? [];
        const siteUrls = urls.filter((url) => url.includes("anshukumar2932.github.io") || url.includes("recap-streak"));
        assert.ok(siteUrls.length > 0 && siteUrls.every((url) => url.startsWith(fallback)), page);

        if (page === "index.html") {
            assert.ok(types.includes("SoftwareApplication"));
            assert.ok(types.includes("WebSite"));
            assert.ok(types.includes("FAQPage"));

            const faq = blocks.find((block) => block["@type"] === "FAQPage");
            assert.ok(faq.mainEntity.length >= 6);
            for (const question of faq.mainEntity) {
                assert.ok(html.includes(question.name), `FAQ not on page: ${question.name}`);
            }
        } else if (page === "blog/index.html") {
            assert.ok(types.includes("CollectionPage"));
            assert.ok(types.includes("ItemList"));
            assert.ok(types.includes("BreadcrumbList"));
        } else if (page.startsWith("blog/")) {
            assert.ok(types.includes("BlogPosting"), page);
            assert.ok(types.includes("BreadcrumbList"), page);
            assert.ok(html.includes("faq-heading"), page);
        } else {
            assert.ok(types.includes("WebPage"), page);
            assert.ok(types.includes("BreadcrumbList"), page);
        }
    }
});

test("SEO: both hosts have matching sitemaps listed in robots.txt", () => {
    const locs = (name) => Array.from(read(name).matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]);

    assert.deepEqual(locs("sitemap.xml").sort(), paths.map((path) => fallback + path).sort());
    assert.deepEqual(locs("sitemap-vercel.xml").sort(), paths.map((path) => vercel + path).sort());

    const robots = read("robots.txt");
    assert.match(robots, /User-agent: \*/);
    assert.match(robots, /Allow: \//);
    assert.ok(robots.includes(`Sitemap: ${fallback}sitemap.xml`));
    assert.ok(robots.includes(`Sitemap: ${vercel}sitemap-vercel.xml`));
});

test("SEO: blog articles are linked from the index and site navigation", () => {
    const blogIndex = read("blog/index.html");

    assert.ok(blogFiles.length >= 8);

    for (const file of blogFiles) {
        assert.ok(blogIndex.includes(`href="${file.replace(".html", "")}.html"`), file);
        assert.ok(paths.includes(`blog/${file}`), file);
    }

    for (const page of ["index.html", "installation.html", "troubleshooting.html", "privacy.html", "terms.html"]) {
        assert.match(read(page), /href="blog\/index\.html"/, page);
    }

    for (const page of paths.filter((path) => path.startsWith("blog/"))) {
        assert.match(read(page), /href="\.\.\/index\.html"/, page);
        assert.match(read(page), /href="index\.html"/, page);
    }
});

test("SEO: blog articles target distinct keyword clusters", () => {
    const clusters = new Set();
    const descriptions = new Set();

    for (const file of blogFiles) {
        const html = read(`blog/${file}`);
        const keywords = meta(html, "name", "keywords")?.content ?? "";
        const description = meta(html, "name", "description")?.content ?? "";
        const blocks = structuredData(html);
        const post = blocks[0]["@graph"].find((node) => node["@type"] === "BlogPosting");

        assert.match(keywords, /leetcode|codeforces/i, file);
        assert.ok(keywords.split(",").length >= 4, file);
        assert.ok(!descriptions.has(description), `${file}: duplicate description`);
        descriptions.add(description);
        clusters.add(post.articleSection);
        assert.equal(post.url, canonical(html), file);
        assert.ok(html.includes("<h2"), file);
    }

    assert.ok(clusters.size >= 6, `Only ${clusters.size} distinct clusters`);
});
