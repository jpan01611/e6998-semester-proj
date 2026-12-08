John Pan  
COMS E6901 — Design for Generative AI: The Humor Project  
Prof. Lydia Chilton

# Semester Project 1 — Iteration 4: Improve the user experience

**Application:** The LOL Report  
**Deployed application:** [https://e6998-semester-proj.vercel.app/](https://e6998-semester-proj.vercel.app/)

## Persona

A humor-study analyst or research administrator who reviews participant responses, determines whether studies are ready for analysis, and compares results. I am designing for analysts who need participant-level information that is useful for understanding outcomes and deciding what to investigate next.

## What changed after the previous iteration

Iteration 3 moved the finding, recommended action, and evidence caveat nearer the top of reports, and improved Study Comparison's query performance. For Iteration 4, I am applying the same user-centered goal to the participant breakdown: analysts need to find meaningful patterns without scanning columns that do not help them interpret study outcomes.

## Feedback guiding this iteration

The previous Iteration 3 report records the third PM review as pending, so I cannot attribute specific comments to a completed review. The feedback guiding this work is to make participant-level data more useful: remove low-value fields such as each participant's last interaction, add filters for navigation events, likes, and like rate, and include relevant context such as whether a participant is or was an undergraduate.

## Revised implementation

I removed the per-participant Last Interaction column from the new-style study report. The table now includes searchable users and range filters for navigation events, number of likes, and like rate. Analysts can also sort the columns, clear filters, see the number of matching users, and page through large result sets.

I added undergraduate status to the participant data. The table displays Current, Former, Never, or Unknown. A Supabase migration adds this profile field, and the report can still load when the migration has not yet been applied. The filter panel does not yet include undergraduate status as a filter.

The table still includes median timing and input-method fields; their usefulness and visual weight need to be checked with analysts. After my meeting with Bradley, I added a “Likely cheaters” shortcut that highlights users with exactly 0% or 100% like rates. This was my addition, not a feature requested by Bradley. Those rates alone do not establish cheating, so I will check whether the label implies more than the data supports.

## Review of the revised version

The focused user-filter tests passed (4/4), covering inclusive range boundaries, combined filters, sorting, and a 100,000-row filter-performance check. The performance test completed in about 10 ms in this local run; this is not a measurement of database or deployed-page response time.

The undergraduate-status migration and real profile values still need verification in the deployed Supabase environment. Iteration 4 deployment and the authenticated workflow have not yet been confirmed. The deployed application may require Google sign-in with an authorized superadmin account.

## Fourth Product Manager review feedback

The fourth review is pending. At the next feedback session, I will demonstrate filtering and sorting the participant table, explain the undergraduate-status values and unknowns, and ask the PM which columns help them make a decision. I will also check whether the filters are easy to discover and whether any labels imply more than the data supports. I will add the PM's actual feedback after the walkthrough.

## Next iteration plan

After the review, I will prioritize the fields and filters analysts say they use, remove or de-emphasize fields that do not support a decision, and rename or remove the “Likely cheaters” shortcut. I will confirm the undergraduate migration and data coverage in the deployed database, then retest filtering, clearing filters, sorting, and pagination with representative study sizes. Finally, I will deploy the revised version and verify the Vercel workflow with an authorized superadmin account.
