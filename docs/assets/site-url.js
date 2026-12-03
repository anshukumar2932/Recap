(function () {
    var fallbackBase = 'https://anshukumar2932.github.io/Recap/';
    var knownPages = ['index.html', 'installation.html', 'troubleshooting.html', 'privacy.html', 'terms.html'];
    var path = window.location.pathname;
    var blogIndex = path.indexOf('/blog/');
    var basePath;

    if (blogIndex !== -1) {
        basePath = path.slice(0, blogIndex + 1);
    } else {
        var file = path.split('/').pop();

        if (knownPages.indexOf(file) === -1) {
            file = '';
        }

        basePath = file ? path.slice(0, -file.length) : path;

        if (basePath.charAt(basePath.length - 1) !== '/') {
            basePath += '/';
        }
    }

    var currentBase = window.location.origin + basePath;

    if (currentBase === fallbackBase) {
        return;
    }

    function rewrite(value) {
        return typeof value === 'string' ? value.split(fallbackBase).join(currentBase) : value;
    }

    var targets = document.querySelectorAll(
        'link[rel="canonical"], meta[property="og:url"], meta[property="og:image"], ' +
        'meta[name="twitter:image"], meta[property="twitter:image"], script[type="application/ld+json"]'
    );

    Array.prototype.forEach.call(targets, function (element) {
        ['href', 'content'].forEach(function (attribute) {
            if (element.hasAttribute(attribute)) {
                element.setAttribute(attribute, rewrite(element.getAttribute(attribute)));
            }
        });

        if (element.textContent) {
            element.textContent = rewrite(element.textContent);
        }
    });
})();
