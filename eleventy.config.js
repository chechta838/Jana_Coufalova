export default function (eleventyConfig) {
    eleventyConfig.addPassthroughCopy("src/style.css");
    eleventyConfig.addPassthroughCopy("src/script.js");
    eleventyConfig.addPassthroughCopy("src/favicon.svg");
    eleventyConfig.addPassthroughCopy("src/logo.svg");
    eleventyConfig.addPassthroughCopy("src/_headers");
    eleventyConfig.addPassthroughCopy("src/admin");
    eleventyConfig.addPassthroughCopy("src/uploads");

    // Články seřazené od nejnovějšího
    eleventyConfig.addCollection("clanky", (collectionApi) =>
        collectionApi.getFilteredByGlob("src/clanky/*.md").sort((a, b) => b.date - a.date)
    );

    // Datum česky, např. „12. října 2026“
    eleventyConfig.addFilter("datumCz", (date) =>
        new Date(date).toLocaleDateString("cs-CZ", { day: "numeric", month: "long", year: "numeric" })
    );

    eleventyConfig.addFilter("limit", (arr, n) => arr.slice(0, n));

    // Ve výsledném webu nechceme komentáře (poznámky zůstávají jen ve zdrojových souborech)
    const bezPrazdnychRadku = (t) => t.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n");

    eleventyConfig.addTransform("bez-komentaru", function (content) {
        if (!(this.page.outputPath || "").endsWith(".html")) return content;
        return bezPrazdnychRadku(content.replace(/<!--[\s\S]*?-->/g, ""));
    });

    eleventyConfig.on("eleventy.after", async ({ dir }) => {
        const fs = await import("node:fs/promises");
        const vycisti = async (soubor, uprava) => {
            const cesta = `${dir.output}/${soubor}`;
            const text = await fs.readFile(cesta, "utf8");
            await fs.writeFile(cesta, bezPrazdnychRadku(uprava(text)));
        };
        // JS: jen řádky, které obsahují pouze komentář (adresy https:// zůstanou nedotčené)
        await vycisti("script.js", (t) => t.replace(/^[ \t]*\/\/.*\n/gm, ""));
        await vycisti("style.css", (t) => t.replace(/\/\*[\s\S]*?\*\//g, ""));
    });

    return {
        dir: { input: "src", output: "_site" },
        templateFormats: ["njk", "md"],
        markdownTemplateEngine: false,
    };
}
