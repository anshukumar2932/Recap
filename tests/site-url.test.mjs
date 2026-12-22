import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import vm from "node:vm";

const script = readFileSync(new URL("../docs/assets/site-url.js", import.meta.url), "utf8");
const fallback = "https://recap-streak.vercel.app/";

function element(attributes = {}, textContent = "") {
    return {
        attributes: { ...attributes },
        textContent,
        hasAttribute(name) {
            return Object.prototype.hasOwnProperty.call(this.attributes, name);
        },
        getAttribute(name) {
            return this.attributes[name] ?? null;
        },
        setAttribute(name, value) {
            this.attributes[name] = value;
        }
    };
}

function apply(location, elements) {
    const selectors = [];
    const document = {
        querySelectorAll(selector) {
            selectors.push(selector);
            return elements;
        }
    };

    vm.runInNewContext(script, { window: { location }, document });
    return selectors;
}

test("site-url: leaves the original host untouched", () => {
    const canonical = element({ href: fallback });
    const jsonLd = element({}, `{"url":"${fallback}","image":"${fallback}assets/recap-og.webp"}`);

    apply({ origin: "https://recap-streak.vercel.app", pathname: "/" }, [canonical, jsonLd]);

    assert.equal(canonical.getAttribute("href"), fallback);
    assert.equal(jsonLd.textContent, `{"url":"${fallback}","image":"${fallback}assets/recap-og.webp"}`);
});

test("site-url: rewrites canonical, social and structured-data URLs on another host", () => {
    const canonical = element({ href: `${fallback}installation.html` });
    const ogUrl = element({ property: "og:url", content: `${fallback}installation.html` });
    const ogImage = element({ property: "og:image", content: `${fallback}assets/recap-og.webp` });
    const twitterImage = element({ name: "twitter:image", content: `${fallback}assets/recap-og.webp` });
    const jsonLd = element({}, JSON.stringify({ url: `${fallback}installation.html`, isPartOf: { url: fallback } }));

    apply(
        { origin: "https://recap.example.com", pathname: "/installation.html" },
        [canonical, ogUrl, ogImage, twitterImage, jsonLd]
    );

    assert.equal(canonical.getAttribute("href"), "https://recap.example.com/installation.html");
    assert.equal(ogUrl.getAttribute("content"), "https://recap.example.com/installation.html");
    assert.equal(ogImage.getAttribute("content"), "https://recap.example.com/assets/recap-og.webp");
    assert.equal(twitterImage.getAttribute("content"), "https://recap.example.com/assets/recap-og.webp");
    assert.deepEqual(JSON.parse(jsonLd.textContent), {
        url: "https://recap.example.com/installation.html",
        isPartOf: { url: "https://recap.example.com/" }
    });
});

test("site-url: keeps the folder path when hosted in a subdirectory", () => {
    const canonical = element({ href: `${fallback}privacy.html` });

    apply({ origin: "https://example.com", pathname: "/projects/Recap/privacy.html" }, [canonical]);

    assert.equal(canonical.getAttribute("href"), "https://example.com/projects/Recap/privacy.html");
});

test("site-url: detects the base from a blog article path", () => {
    const canonical = element({ href: `${fallback}blog/leetcode-streak-tracker.html` });

    apply({ origin: "https://anshukumar2932.github.io/Recap", pathname: "/blog/leetcode-streak-tracker.html" }, [canonical]);
    assert.equal(
        canonical.getAttribute("href"),
        "https://anshukumar2932.github.io/Recap/blog/leetcode-streak-tracker.html"
    );

    const subfolderCanonical = element({ href: `${fallback}blog/leetcode-streak-tracker.html` });
    apply({ origin: "https://example.com", pathname: "/Recap/blog/index.html" }, [subfolderCanonical]);
    assert.equal(subfolderCanonical.getAttribute("href"), "https://example.com/Recap/blog/leetcode-streak-tracker.html");
});

test("site-url: treats /index.html as the site root", () => {
    const canonical = element({ href: fallback });
    const ogImage = element({ property: "og:image", content: `${fallback}assets/recap-og.webp` });

    apply({ origin: "https://recap.pages.dev", pathname: "/Recap/index.html" }, [canonical, ogImage]);

    assert.equal(canonical.getAttribute("href"), "https://recap.pages.dev/Recap/");
    assert.equal(ogImage.getAttribute("content"), "https://recap.pages.dev/Recap/assets/recap-og.webp");
});

test("site-url: queries canonical, social and structured-data nodes", () => {
    const selectors = apply({ origin: "https://example.com", pathname: "/" }, []);

    assert.equal(selectors.length, 1);
    assert.match(selectors[0], /link\[rel="canonical"\]/);
    assert.match(selectors[0], /meta\[property="og:url"\]/);
    assert.match(selectors[0], /meta\[property="og:image"\]/);
    assert.match(selectors[0], /meta\[name="twitter:image"\]/);
    assert.match(selectors[0], /script\[type="application\/ld\+json"\]/);
});

test("site pages load the shared script and point to existing social images", () => {
    const docsDir = new URL("../docs/", import.meta.url);
    const pages = readdirSync(docsDir).filter((name) => name.endsWith(".html") && name !== "linkedin.html");

    assert.ok(pages.length > 0);

    for (const page of pages) {
        const html = readFileSync(new URL(page, docsDir), "utf8");
        assert.match(html, /<script src="assets\/site-url\.js"><\/script>/, page);

        for (const match of html.matchAll(/(?:property="og:image"|name="twitter:image") content="([^"]+)"/g)) {
            const file = match[1].replace(fallback, "");
            assert.ok(existsSync(new URL(file, docsDir)), `${page}: ${file}`);
        }
    }
});

test("site-url: blog pages load the shared script with the correct relative path", () => {
    const blogDir = new URL("../docs/blog/", import.meta.url);
    const pages = readdirSync(blogDir).filter((name) => name.endsWith(".html") && name !== "linkedin.html");

    assert.ok(pages.length > 1);

    for (const page of pages) {
        const html = readFileSync(new URL(page, blogDir), "utf8");
        assert.match(html, /<script src="\.\.\/assets\/site-url\.js"><\/script>/, page);
        assert.match(html, /href="\.\.\/assets\/style\.css"/, page);
    }
});

test("site-url: rewrites every structured-data URL used by the SEO schema", () => {
    const dirs = [
        new URL("../docs/", import.meta.url),
        new URL("../docs/blog/", import.meta.url)
    ];

    for (const dir of dirs) {
        const pages = readdirSync(dir).filter((name) => name.endsWith(".html") && name !== "linkedin.html");

        for (const page of pages) {
            const html = readFileSync(new URL(page, dir), "utf8");
            const blocks = Array.from(
                html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
                (match) => element({}, match[1])
            );

            assert.ok(blocks.length > 0, page);

            apply({ origin: "https://example.com", pathname: "/" }, blocks);

            for (const block of blocks) {
                assert.ok(!block.textContent.includes("recap-streak.vercel.app"), page);
                assert.ok(block.textContent.includes("https://example.com/"), page);
                assert.doesNotThrow(() => JSON.parse(block.textContent), page);
            }
        }
    }
});
