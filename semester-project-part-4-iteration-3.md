John Pan  
COMS E6901 — Design for Generative AI: The Humor Project  
Prof. Lydia Chilton

# Semester Project 1 — Iteration 3: Refine and complete the upgrade

**Application:** The LOL Report  
**Deployed application:** [https://e6998-semester-proj.vercel.app/](https://e6998-semester-proj.vercel.app/)

## Persona

A humor-study analyst or research administrator who reviews participant responses, determines whether studies are ready for analysis, and compares results. I am designing for analysts who want to see what changed, how much evidence supports the finding, and what to do next without scrolling through a detailed table.

## What changed after the previous iteration

Iteration 2 added charts, summary statistics, and interpretation to help analysts make sense of study results. In the PM review, Study Comparison emerged as the priority. Its guidance still sat below the side-by-side metrics table, so analysts had to scroll through the table to find the takeaway. Switching to a different study pair took about 10 seconds in my local walkthrough. For Iteration 3, I focused on making the guidance easier to find and reducing the wait between comparisons.

## Revised implementation

I moved the recommended action, interpretation, and evidence summary directly below Refresh and above Side-by-Side Metrics. The action card gives analysts a finding, a practical next step, and a caveat about the evidence. I applied the same layout to the other reports by moving their existing interpretation and summary cards closer to the top.

I also replaced the paginated vote downloads in Study Comparison with one indexed PostgreSQL query. The database computes vote counts, caption coverage, and overlap and returns two summary rows for the selected pair. I applied the migration to the Supabase database used by the app.

## Review of the revised version

The new order lets analysts see the takeaway before deciding whether to inspect the detailed metrics. The production build passed, and the SQL query took 59 ms on a local fixture with 100,000 votes. The goal is under one second from clicking Refresh to seeing updated results. That timing still needs to be verified with real study pairs.

I confirmed that the Vercel URL redirects to sign-in. The authenticated workflow still needs a check with an authorized Google account.

## Third Product Manager review feedback

The third review is pending. At the next feedback session, I will switch study pairs and ask the PM to find the recommended action and explain the evidence before opening the table. I will check whether the new order is easy to follow, whether the loading state makes it clear when the results have updated, and whether the response feels fast enough. I will record the PM's feedback after the walkthrough.

## Next iteration plan

I plan to join meetings with the professor to understand how she experiences The LOL Report. I will ask her to choose two studies, explain what the comparison tells her, and decide what she would do next. I will use the places where she hesitates or looks for more evidence, together with the PM's feedback, to decide which guidance, labels, or defaults to revise.
