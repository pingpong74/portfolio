/* =========================================================
   content.js — ALL of the editable copy for the portfolio.
   Edit this file only. Nothing else needs touching.
   ========================================================= */

window.SITE = {

  /* ---------------------------------------------------------
     CHARACTER ATTRIBUTES  (shown as segmented bars)
     value = 0..100
     --------------------------------------------------------- */
  stats: [
    { label: 'Performance',  value: 90, icon: 'book' },
    { label: 'Frontend',  value: 65, icon: 'book' },
    { label: 'Backend',   value: 70, icon: 'chest' },
    { label: 'Tooling',   value: 82, icon: 'sword' },
    { label: 'Design eye', value: 70, icon: 'flower' },
    { label: 'Side-quests', value: 100, icon: 'controller' }
  ],

  /* ---------------------------------------------------------
     QUEST LOG — your projects.
     status: "cleared" | "wip" | "side" | "epic"
       cleared → green CLEARED badge
       wip     → gold IN PROGRESS badge
       side    → blue SIDE QUEST badge
       epic    → pink EPIC STORY badge
     icon: sword | potion | book | gem | flower | controller
           | film | envelope | chest | scroll
     links: [] hides the button row
     --------------------------------------------------------- */
  projects: [
    {
      title: 'Server monitor',
      status: 'wip',
      icon: 'scroll',
      writeup:
        'A server monitor which can gather logs and usage statistics and send them over to you',
      tags: ['Experiment'],
      links: [
        { label: '◈ Code', url: 'https://github.com/pingpong74/server_monitor' }
      ]
    },
    {
      title: 'Salespush',
      status: 'wip',
      icon: 'film',
      writeup:
        'A rust based sales force clone to see how much we can push Performance',
      tags: ['Axum', 'Experiment'],
      links: [
        //{ label: '◈ Code', url: 'https://github.com/pingpong74/sgpu' }
      ]
    },
    {
      title: 'sgpu — Vulkan Task Graph',
      status: 'cleared',
      icon: 'potion',
      writeup:
        'A Rust-based Vulkan task graph framework that automatically derives GPU execution dependencies from resource usage. Implements automatic synchronization, memory aliasing, multi-queue scheduling and per-node GPU profiling using timestamp queries.',
      tags: ['Rust', 'Vulkan', 'GPU Computing', 'Concurrency'],
      links: [
        { label: '◈ Code', url: 'https://github.com/pingpong74/sgpu' }
      ]
    },
    {
      title: 'GPU N-Body Simulation',
      status: 'cleared',
      icon: 'gem',
      writeup:
        'A GPU-accelerated N-body physics simulation built with Rust, Vulkan and Slang, simulating over a million particles at approximately 30 FPS. Implements GPU-side LBVH construction using Karras\' algorithm, radix sorting and stackless BVH traversal for force calculations.',
      tags: ['Rust', 'Vulkan', 'Physics Simulation'],
      links: [
        { label: '◈ Code', url: 'https://github.com/pingpong74/N-body' }
      ]
    },
    {
      title: 'Boreal Engine',
      status: 'wip',
      icon: 'chest',
      writeup:
        'An experimental game engine written in Rust, built around an ECS architecture and a custom rendering system. A playground for exploring engine architecture, real-time rendering, entity management and low-level graphics programming.',
      tags: ['Rust', 'Vulkan', 'ECS', 'Game Engine'],
      links: [
        { label: '◈ Code', url: 'https://github.com/pingpong74/boreal-engine' }
      ]
    },
    {
      title: 'Minceraft',
      status: 'side',
      icon: 'controller',
      writeup:
        'A Minecraft-inspired voxel game implemented in Rust using Vulkano. An exploration of voxel rendering, procedural worlds and the graphics and data structures needed to render block-based environments.',
      tags: ['Rust', 'Vulkano', 'Voxel Rendering', 'Game Development'],
      links: [
        { label: '◈ Code', url: 'https://github.com/pingpong74/minceraft' }
      ]
    }
  ],

  /* ---------------------------------------------------------
     CUTSCENES — videos.
     kind:  "file"   → src is a .mp4 / .webm you host (assets/demo.mp4)
            "youtube"→ src is a YouTube URL (embedded on click)
            "vimeo"  → src is a Vimeo URL
     src: null  → shows an "insert tape" placeholder card
     --------------------------------------------------------- */
  videos: [
    {
      title: 'Minceraft',
      desc: 'Minceraft demo',
      kind: 'file',
      src: 'assets/minceraft.mp4',          /* e.g. 'assets/demo.mp4' */
      poster: null,       /* e.g. 'assets/demo-poster.png' */
      duration: '0:23'
    },
    {
      title: 'N-body',
      desc: 'N-body demo',
      kind: 'file',
      src: 'assets/n-body.mp4',          /* e.g. 'https://www.youtube.com/watch?v=XXXXXXXXXXX' */
      poster: null,
      duration: '0:23'
    }
  ],

  /* ---------------------------------------------------------
     INVENTORY — skills & tools
     cat: "code" | "craft" | "gear"
     --------------------------------------------------------- */
  skills: [
    { name: 'Rust', icon: 'book', cat: 'code', note: 'Daily driver since forever.' },
    { name: 'C++', icon: 'book', cat: 'code', note: 'The starter class I chose' },
    { name: 'Python',   icon: 'potion', cat: 'code', note: 'Scripts, data wrangling and automation potions.' },
    { name: 'Performance', icon: 'sword', cat: 'craft', note: 'Trimming bundle size like it owes me money.' },
    { name: 'Git',      icon: 'scroll', cat: 'gear', note: 'Small commits, tidy history, no force-push panic.' },
    { name: 'Docker',   icon: 'chest', cat: 'gear', note: 'Ships the same everywhere' },
    { name: 'Linux',    icon: 'controller', cat: 'gear', note: 'Terminal home turf.' }
  ],

  /* ---------------------------------------------------------
     SAVE POINT — how to reach you.
     --------------------------------------------------------- */
  links: [
    { label: '✉ Email', url: 'mailto:arpanbajpai8@gmail.com', icon: 'envelope' },
    { label: '◈ GitHub', url: 'https://github.com/pingpong74', icon: 'chest' },
    { label: '▤ Résumé', url: 'assets/resume.pdf', icon: 'scroll', external: true }
  ]
};
