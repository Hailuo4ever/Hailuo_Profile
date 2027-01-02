(function (global) {
  "use strict";

  /* ==========================================================================
     Projects Catalog — Conservative, Extensible Data Configuration
     --------------------------------------------------------------------------
     Required fields for each project:
       - name:    Display name of the project
       - summary: Brief introduction (supports Chinese & English)
       - repoUrl: GitHub repository URL

     Optional future-proof fields (safely hidden when omitted):
       - cover:      e.g. "assets/project-cover.webp" (optional card & detail image)
       - year:       e.g. "2026"
       - role:       e.g. "Author" / "Core Contributor"
       - tags:       e.g. ["TypeScript", "Canvas"]
       - highlights: e.g. ["Key note 1", "Key note 2"]
       - extraLinks: e.g. [{ label: "Live Demo", url: "https://..." }]
     ========================================================================== */
  global.HAILUO_PROJECTS = [
    {
      name: "Hailuo Blog",
      year: "2026",
      summary:
        "My personal blog built with Astro and the Firefly theme, hosted on Cloudflare Workers with R2 image storage for algorithm notes, contest write-ups, and daily logs.",
      tags: ["Astro", "TypeScript", "Cloudflare Workers", "Cloudflare R2"],
      repoUrl: "https://github.com/Hailuo4ever/Hailuo_blog",
      extraLinks: [
        {
          label: "Live Site",
          url: "https://blog.hailuo4ever.com",
        },
      ],
    },
    {
      name: "Hailuo Profile",
      year: "2027",
      summary:
        "This Persona 3 Reload-styled personal homepage built with vanilla HTML, CSS, and JavaScript, featuring adaptive 4K video loops, Canvas transitions, and Web Audio SFX.",
      tags: ["HTML5 / CSS3", "Vanilla JS", "Canvas 2D", "Web Audio API"],
      repoUrl: "https://github.com/Hailuo4ever/Hailuo_Profile",
    },
    {
      name: "ACM Info Manager",
      year: "2026",
      summary:
        "A management platform for Tiangong University's ACM club handling contest rosters, QR-code reimbursement and certificate submissions, review queues, and exports.",
      tags: ["TypeScript", "Node.js", "Vite", "Docker"],
      repoUrl: "https://github.com/Hailuo4ever/ACM-Info-Manager",
    },
    {
      name: "TGU Courses Selection",
      year: "2026",
      summary:
        "A Windows desktop course-planning tool for Tiangong University students, featuring drag-and-drop timetable scheduling, conflict detection, and study-plan syncing.",
      tags: ["Electron", "React", "TypeScript", "Tailwind CSS"],
      repoUrl: "https://github.com/Hailuo4ever/TGU-Courses-Selection",
      extraLinks: [
        {
          label: "Latest Release",
          url: "https://github.com/Hailuo4ever/TGU-Courses-Selection/releases/latest",
        },
      ],
    },
    {
      name: "GPA Calculator",
      year: "2026",
      summary:
        "An offline Windows desktop GPA and grade manager built with C++20, Qt Quick, and SQLite. Tracks semester courses with flexible credit inclusion and JSON backups.",
      tags: ["C++20", "Qt 6 / QML", "SQLite"],
      repoUrl: "https://github.com/Hailuo4ever/GPA_calculator",
    },
  ];
})(window);
