#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const appDir = path.join(__dirname, "..", "app");
let errors = [];
let warnings = [];

function checkFiles(dir) {
  const files = fs.readdirSync(dir, { withFileTypes: true });

  files.forEach((file) => {
    const fullPath = path.join(dir, file.name);

    if (file.isDirectory()) {
      // Check for dynamic routes
      if (file.name.includes("[") && file.name.includes("]")) {
        const pageFile = path.join(fullPath, "page.tsx");
        const pageFileJs = path.join(fullPath, "page.ts");

        if (fs.existsSync(pageFile) || fs.existsSync(pageFileJs)) {
          const content = fs.readFileSync(
            fs.existsSync(pageFile) ? pageFile : pageFileJs,
            "utf-8"
          );

          if (!content.includes("generateStaticParams")) {
            errors.push(
              `❌ Dynamic route [${file.name}] missing generateStaticParams in ${path.relative(
                appDir,
                fullPath
              )}`
            );
          }
        }
      }

      checkFiles(fullPath);
    } else if (
      file.name.endsWith(".tsx") ||
      file.name.endsWith(".ts") ||
      file.name.endsWith(".jsx") ||
      file.name.endsWith(".js")
    ) {
      const content = fs.readFileSync(fullPath, "utf-8");
      const relativePath = path.relative(appDir, fullPath);

      // Check for forbidden patterns
      const forbiddenPatterns = [
        {
          pattern: /getServerSideProps/,
          name: "getServerSideProps",
        },
        {
          pattern: /getStaticProps.*dynamic\s*=\s*['"]force-dynamic['"]/,
          name: "dynamic force-dynamic",
        },
        {
          pattern: /'use server'/,
          name: "use server",
        },
        {
          pattern: /from\s+['"]next\/headers['"]/,
          name: "next/headers",
        },
        {
          pattern: /cookies\(/,
          name: "cookies()",
        },
        {
          pattern: /from\s+['"]server-only['"]/,
          name: "server-only",
        },
      ];

      forbiddenPatterns.forEach(({ pattern, name }) => {
        if (pattern.test(content)) {
          errors.push(`❌ ${relativePath}: Uses forbidden '${name}'`);
        }
      });

      // Check for API routes (should not exist in app/)
      if (file.name === "route.ts" || file.name === "route.js") {
        errors.push(`❌ ${relativePath}: API routes not allowed in static export`);
      }

      // Warn about potential issues
      if (
        file.name === "page.tsx" &&
        !content.includes("'use client'")
      ) {
        warnings.push(
          `⚠️  ${relativePath}: Page should typically include 'use client' directive`
        );
      }
    }
  });
}

console.log("🔍 Checking static export compatibility...\n");

try {
  if (fs.existsSync(appDir)) {
    checkFiles(appDir);
  } else {
    console.log(`⚠️  app directory not found at ${appDir}`);
  }

  if (errors.length > 0) {
    console.log("❌ Static export validation FAILED:\n");
    errors.forEach((e) => console.log(e));
    console.log(`\n❌ ${errors.length} error(s) found`);
    process.exit(1);
  }

  if (warnings.length > 0) {
    console.log("⚠️  Warnings:\n");
    warnings.forEach((w) => console.log(w));
    console.log();
  }

  console.log("✅ Static export validation PASSED");
  console.log("✨ Ready to build with: npm run build");
  process.exit(0);
} catch (error) {
  console.error("❌ Error during validation:", error.message);
  process.exit(1);
}

