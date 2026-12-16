# Content draft: My portfolio reached 100 in every PageSpeed category

Status: draft, not published.

Slug: `pagespeed-100`

Excerpt: Four 100s and 3/3 for agentic browsing in a mobile PageSpeed run. The result, the engineering behind it, and what I want to hear from other developers.

## Blog article

My personal website reached the highest available scores in its mobile PageSpeed Insights report: 100 for Performance, Accessibility, Best Practices and SEO, plus 3/3 for Agentic Browsing.

That is a result I wanted to reach, and I am pleased to have the report to back it up.

## The measured result

The November 1, 2026 report tested the English portfolio page using an emulated Moto G Power and a throttled Slow 4G connection.

| Category | Score |
| --- | --- |
| Performance | 100/100 |
| Accessibility | 100/100 |
| Best Practices | 100/100 |
| SEO | 100/100 |
| Agentic Browsing | 3/3 |

The performance measurements were:

- First Contentful Paint: 1.3 s
- Largest Contentful Paint: 1.3 s
- Total Blocking Time: 0 ms
- Cumulative Layout Shift: 0.001
- Speed Index: 1.3 s

[Run a new mobile test on the current .com site](https://pagespeed.web.dev/analysis?url=https%3A%2F%2Foleksandr-vinichenko.com%2Fen%2F&form_factor=mobile).

## The work behind the scores

The portfolio serves prerendered HTML for its five languages, with critical CSS included in the document. The initial page can show its content without waiting for the full application to render in the browser. Interactive features still have their own JavaScript, so deciding what belongs in the initial load matters.

The last SEO and agentic-browsing fixes were small but concrete: adding the missing meta description, serving a valid robots.txt, and providing an llms.txt summary with useful links.

There was a routing detail behind those missing files. Their URLs returned the application's HTML fallback. A browser could display that response, but a crawler expecting a text document could not use it correctly. The files now return the expected content, and explicit server routes keep missing crawler documents from silently becoming application pages.

I also checked the deployed dev preview after CI completed. Its desktop and mobile audits passed SEO and all three applicable agentic-browsing checks.

## What I take from this

This is a perfect score for the recorded audit run. PageSpeed reports can vary, and this report has no field-user data. Automated accessibility checks also cover only part of the experience. I still need to keep checking keyboard navigation, interactions and performance as the site changes.

For now, I have a measurable result I can link to alongside the project, and a useful baseline for future changes.

If you have worked on web performance, what change made the biggest difference on your project? I would like to hear what helped, what surprised you, or where you decided further optimisation was no longer worth the tradeoff.

## LinkedIn copy

My personal website reached 100 in all four mobile PageSpeed categories: Performance, Accessibility, Best Practices and SEO. Agentic Browsing passed 3/3 checks too.

The recorded run used an emulated Moto G Power on a throttled Slow 4G connection. Largest Contentful Paint was 1.3 seconds, Total Blocking Time was 0 ms, and Cumulative Layout Shift was 0.001. I am pleased to have a measured result to put alongside the project.

The portfolio serves prerendered HTML with critical CSS. The last SEO and agentic-browsing fixes were smaller: a meta description, robots.txt and llms.txt. Those file URLs had been returning the app's HTML fallback, so fixing the responses mattered as much as adding the files.

This is a perfect score for that audit run. There is no field-user data in the report, and automated accessibility checks still need manual follow-up. I now have a useful baseline to check as the site grows.

What change made the biggest performance difference on a project you built? I would like to hear about the wins, surprises and tradeoffs behind your results.

## X copy

My portfolio hit four mobile PageSpeed 100s and 3/3 Agentic Browsing. What performance fix made the biggest difference on your project?

## Project-card recommendation

Yes. Use one compact result with a link to the report:

> Mobile PageSpeed: 100 in Performance, Accessibility, Best Practices and SEO. Agentic browsing: 3/3. Tested Nov 2026.

Keep the date and mobile scope visible. Use the detailed project view for the underlying metrics and engineering explanation. The project card shows the dated score summary, with a PageSpeed Insights link in the project detail view.

## Publishing notes

The JSON file matches CreateBlogPostPayload and is marked Draft; it has not been submitted or published. Paste the LinkedIn and X text into their existing fields. The publishing service adds the article URL, so these fields intentionally contain no links. The proposed article URL is only valid after publication. Use a screenshot of the supplied PageSpeed report as the cover if desired; imageUrls is empty until an image is uploaded.

## CV research notes

- TechnoLogica describes more than 200 specialists on its [official company page](https://technologica.com/about-us/). The CV uses the conservative 200+ figure, at company level.
- Atomity self-reports 2-10 employees on its [LinkedIn company profile](https://www.linkedin.com/company/atomity-de). The CV explicitly attributes that range to LinkedIn. [Wellfound](https://wellfound.com/company/atomity-1) lists 11-50, so neither figure establishes the exact headcount during the internship or the size of the engineering team.
- Burgas Municipality identifies Coding Kids as a [summer programme organised with VSCPI](https://www.burgas.bg/bg/novini/veche-e-otvorena-registratsiyata-za-obuchenieto-po-programirane-za-detsa-coding-kids-burgas). No staff count has been added.
- No reliable Vectant team count or personal departure reason was verified. These are omitted. The existing month/year employment dates are retained; abbreviated month names use less space.

## What changed

The CV adds company and programme context, makes project types easier to identify, and replaces the portfolio's line-count claim with the verified mobile PageSpeed result. Internship and summer-programme labels explain the supported context of short roles; personal exit reasons are not inferred. The English PDF remains one A4 page at normal print scale.

The post copy leads with the measured result, explains specific implementation work, and ends with an invitation for readers to share their own performance work. The limitation applies to the recorded audit run and does not imply field Core Web Vitals or complete accessibility compliance.
