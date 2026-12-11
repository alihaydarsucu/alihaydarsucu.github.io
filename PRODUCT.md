# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Two audiences of equal weight (confirmed):
- Hiring engineers and recruiters in Türkiye's defence and robotics industry (Baykar, Aselsan, Havelsan, T3 Foundation and peers) deciding in about a minute whether to open the CV and reach out for an internship or job.
- Peers and community: Teknofest teammates, club members and students browsing projects, talks and photos.

## Product Purpose
Personal portfolio of Ali Haydar Sucu, a Computer Engineering student at Ankara Yıldırım Beyazıt University (expected Jun 2028). It shows who he is, what he has built on real hardware, and makes contacting him or downloading the CV immediate. Success: a visitor leaves knowing he writes embedded and ROS 2 software that runs on real vehicles, and either downloads the CV or opens a project.

## Positioning
Not a generic "student developer" page: the work is field robotics and embedded systems with verifiable outcomes: an unmanned surface vehicle that placed 10th of 284 teams at Teknofest Mavi Vatan, an indoor mapping stack built during a T3 Gemstone (Baykar • T3 Foundation) internship that later became the official t3gemstone/ugv-ros repository, QA of ~500 Gemstone O1 boards, and an LLM assistant deployed on a public campus kiosk.

## Operating Context
Static site on GitHub Pages (alihaydarsucu.github.io), plain HTML/CSS/JS, no build step. Bilingual with separate files per language (index/tr, skills/yetenekler, projects/projeler, experience/deneyim, photos/fotograflar). CV is built from cv/cv.tex by GitHub Actions. A local admin panel (admin/yonetim) manages photos and is out of scope for redesign.

## Capabilities and Constraints
- Must keep: EN/TR language switch and URLs, dark/light theme toggle, project image galleries, GitHub repo listing with filters, experience "read more", photo archive with search/filter/lightbox, CV download.
- JS (script.js, photos.js) binds to existing class names and ids; preserve them.

## Brand Commitments
- Lambda (Λ) mark with orange heartbeat pulse, including the intro animation (Images/Icons/*). Confirmed binding.
- Theme toggle (light and dark). Confirmed binding.
- Profile photo (Images/Profile-320.webp, Images/Profile-640.webp). Confirmed binding.

## Evidence on Hand
- CV content: cv/cv.tex (education, experience, projects, certifications, talks).
- Project images: Images/Projects/*.webp (Pusula GCS, Ayaz, indoor mapping, Terranova, FocusPath, STM32).
- Organisation logos: Images/Places/*.
- Verifiable links: Teknofest certificate verification, GitHub repos, YouTube demo videos, focuspath.me, terranova.fly.dev.
- No testimonials, no metrics beyond those in the CV; do not invent any.

## Product Principles
1. Show the hardware and the outcome, not adjectives.
2. Every claim links to evidence (repo, video, certificate).
3. A recruiter reaches the CV and contact in one move from any page.
4. Both languages are first-class; neither is a translation afterthought.
