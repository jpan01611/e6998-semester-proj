John Pan  
COMS E6901 — Design for Generative AI: The Humor Project  
Prof. Lydia Chilton

# Semester Project 1 — Iteration 5: Validate and prepare the final demonstration

**Application:** The LOL Report  
**Deployed application:** [https://e6998-semester-proj.vercel.app/](https://e6998-semester-proj.vercel.app/)

## Persona

I am designing for Professor Lydia Chilton and the course staff, including head TA Michael Rogers and PM Bradley Fang. They need to find studies with usable activity and decide whether a participant’s unusual responses are an isolated case or a pattern worth reviewing before contacting them.

## Feedbacks guiding this implementation

Iteration 4 put the **Likely cheaters** filter on the newest study’s participant table. In our first meeting, Professor Chilton asked how she could tell whether someone flagged in that study had shown the same behavior in other studies. Bradley recommended a smaller set of columns focused on like rate, median time to the next caption, median time to like, and undergraduate status. Michael said the study questionnaire could collect undergraduate status in future studies.

## Revised implementation

I created a Fall 2026 Study Participants tab that brings together each person’s activity across the semester. I kept Bradley’s four fields in the sortable overview. The dashboard now previews the newest study with activity, Study Detail keeps the per-study table, and older studies are available in Past Semesters.

After Professor Chilton’s follow-up, I excluded studies with zero recorded activity from active reports. A single navigation event or vote keeps a study visible, including partial participation. An expanded participant row shows every eligible study and compares the person’s like rate and timing with the study averages. Missed studies show **No recorded participation** alongside those averages.

In review mode, a study is flagged when the participant’s like rate is above 95% or below 5% and their median time to the next caption is at most one second. The red **Across studies** warning starts at 30% of studies joined. Yellow **Occasional** covers flags below 30%. The count, percentage, and longest consecutive streak appear at the top of the expanded row. These flags tell course staff where to look more closely before deciding whether to follow up.

## Review of the revised version

The production build and targeted checks passed. A local database fixture verified that empty studies are excluded and that a vote alone or a navigation event alone keeps a study visible. This addresses the original problem of opening the dashboard on a study with no participant activity. The participant tests covered the 30% boundary, and a rendering check verified that missed studies still show study averages. I confirmed that the Vercel URL redirects to sign-in. The authenticated Iteration 5 workflow still needs verification with an authorized Google account.

## Fifth review feedback

I showed Professor Chilton the semester-wide review flow in a follow-up meeting. She found the empty studies distracting and the expanded participant statistics hard to read. She wanted studies with any activity to stay visible and a clearer way to compare an individual’s response with what was typical for the study. That feedback drove the activity filter and the side-by-side comparisons. I have yet to walk Bradley through the final revision.

## Next iteration plan

For the final demo, I’ll verify the deployed workflow with authorized Google sign-in. I’ll ask Bradley and Professor Chilton to open the latest active study, find a participant with a flag, and explain what the percentage and a missed study mean before deciding whether to follow up. I’ll use any confusion about partial participation, small study counts, or the warning labels to make the final wording adjustments.
